import { createHash } from 'node:crypto'
import { basename, join } from 'node:path'
import {
  ensureDir,
  importedCardsDir,
  listFiles,
  mineCardsDir,
  normalizeNewlines,
  nowIso,
  oneLine,
  outboxDir,
  readText,
  removeFile,
  writeFileAtomic,
} from './paths.js'
import { getSettings } from './settings.js'
import { generateCardText } from './llm.js'

export function parseCardMd(text) {
  const source = normalizeNewlines(text).trim()
  const lines = source.split('\n')
  let index = 0
  const nextNonEmpty = () => {
    while (index < lines.length && !lines[index].trim()) index += 1
    return index < lines.length ? lines[index++] : ''
  }
  const title = oneLine(nextNonEmpty()).replace(/^#{1,6}\s*/, '')
  const intro = oneLine(nextNonEmpty()).replace(/^(一句话(?:简介)?|简介|介绍)\s*[:：]\s*/, '')
  const zhihuId = oneLine(nextNonEmpty())
  const prompt = lines.slice(index).join('\n').trim()
  if (!title) throw new Error('第 1 行标题不能为空')
  if (!intro) throw new Error('第 2 行简介不能为空')
  if (!zhihuId) throw new Error('第 3 行知乎 ID 不能为空')
  if (!prompt) throw new Error('第 4 行起的人设 prompt 不能为空')
  return { title, intro, zhihuId, prompt }
}

export function serializeCardMd(card) {
  return `${oneLine(card.title)}\n${oneLine(card.intro)}\n${oneLine(card.zhihuId)}\n${String(card.prompt || '').trim()}\n`
}

export function cardIdFor(text) {
  return `card_${createHash('sha1').update(text).digest('hex').slice(0, 12)}`
}

async function readCard(path, kind) {
  const text = await readText(path)
  const parsed = parseCardMd(text)
  const id = basename(path, '.md')
  return { id, kind, path, updatedAt: nowIso(), ...parsed, text: serializeCardMd(parsed) }
}

export async function listCards(kind) {
  const dir = kind === 'imported' ? importedCardsDir() : mineCardsDir()
  await ensureDir(dir)
  const cards = []
  const errors = []
  for (const path of await listFiles(dir, '.md')) {
    try {
      cards.push(await readCard(path, kind))
    } catch (error) {
      errors.push({ path, error: error?.message || String(error) })
    }
  }
  cards.sort((a, b) => String(a.title).localeCompare(String(b.title), 'zh-Hans-CN'))
  return { cards, errors }
}

export async function cardById(kind, id) {
  const dir = kind === 'imported' ? importedCardsDir() : mineCardsDir()
  const safe = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!safe) return undefined
  try {
    return await readCard(join(dir, `${safe}.md`), kind)
  } catch {
    return undefined
  }
}

export async function saveMineCard(card, desiredId) {
  const parsed = parseCardMd(serializeCardMd(card))
  const id = String(desiredId || cardIdFor(serializeCardMd(parsed))).replace(/[^a-zA-Z0-9_-]/g, '')
  await ensureDir(mineCardsDir())
  const path = join(mineCardsDir(), `${id}.md`)
  await writeFileAtomic(path, serializeCardMd(parsed))
  return { id, kind: 'mine', path, ...parsed, text: serializeCardMd(parsed) }
}

export async function importCard(text) {
  const parsed = parseCardMd(text)
  const md = serializeCardMd(parsed)
  const id = cardIdFor(md)
  await ensureDir(importedCardsDir())
  const path = join(importedCardsDir(), `${id}.md`)
  await writeFileAtomic(path, md)
  return { id, kind: 'imported', path, ...parsed, text: md }
}

export async function deleteCard(kind, id) {
  const dir = kind === 'imported' ? importedCardsDir() : mineCardsDir()
  const safe = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!safe) return false
  await removeFile(join(dir, `${safe}.md`))
  return true
}

const PERSONA_CATEGORIES = new Set(['preference', 'decision', 'voice'])

export async function cardContextForWorkspace(project) {
  const { listMemory } = await import('./memory.js')
  const items = (await listMemory(project)).filter(item => PERSONA_CATEGORIES.has(item.category))
  const memoryItems = items
    .filter(item => item.category !== 'voice' && String(item.quote || '').trim())
    .slice(0, 40)
  const voiceItems = items
    .filter(item => item.category === 'voice' && String(item.quote || '').trim())
    .slice(0, 20)
  const memory = memoryItems
    .map(item => `- [${item.category}] ${item.quote}`)
    .join('\n')
  const voice = voiceItems
    .map(item => `- ${item.quote}`)
    .join('\n')
  const voiceChars = voiceItems.reduce((total, item) => total + String(item.quote || '').length, 0)
  return {
    projectTitle: project.meta?.title || project.canonical,
    memoryText: memory.slice(0, 9000),
    voiceText: voice.slice(0, 5000),
    voiceCount: voiceItems.length,
    voiceChars,
    memoryCount: memoryItems.length,
  }
}

export function normalizeZhihuId(input) {
  const value = String(input || '').trim().replace(/^@/, '')
  const match = /zhihu\.com\/people\/([^/?#]+)/i.exec(value)
  if (match) {
    try { return decodeURIComponent(match[1]) } catch { return match[1] }
  }
  return value
}

export async function generateCard(ctx, project, zhihuId, signal) {
  const id = normalizeZhihuId(zhihuId)
  if (!id) throw new Error('请先填写你的知乎 ID 或主页链接')
  const context = await cardContextForWorkspace(project)
  if (context.voiceCount < 2 || context.voiceChars < 80) {
    throw new Error(`用户原话样本不足（${context.voiceCount} 条 / ${context.voiceChars} 字）。至少需要 2 条用户原话、合计 80 字以上；先多聊几轮，或补充用户原话记忆后再生成，避免把助手的话当人格。`)
  }
  const evidence = {
    voiceCount: context.voiceCount,
    voiceChars: context.voiceChars,
    memoryCount: context.memoryCount,
  }
  const warning = context.voiceCount < 3 || context.voiceChars < 120
    ? `原话样本偏少（${context.voiceCount} 条 / ${context.voiceChars} 字），卡片可能偏概括；建议多聊几轮再生成。`
    : ''
  let text
  let parsed
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      text = await generateCardText(ctx, { ...context, zhihuId: id }, signal)
      parsed = parseCardMd(text)
      return { md: serializeCardMd(parsed), card: parsed, attempts: attempt + 1, evidence, warning }
    } catch (error) {
      lastError = error
    }
  }
  throw new Error(`人设卡生成失败：${lastError?.message || lastError}`)
}

export async function publishCards(ids) {
  const settings = await getSettings()
  await ensureDir(outboxDir())
  const results = []
  for (const id of Array.isArray(ids) ? ids : []) {
    const card = await cardById('mine', id)
    if (!card) {
      results.push({ id, ok: false, error: '卡片不存在' })
      continue
    }
    const md = serializeCardMd(card)
    const outboxPath = join(outboxDir(), `${card.id}.md`)
    await writeFileAtomic(outboxPath, md)
    if (settings.websiteUrl) {
      try {
        const form = new FormData()
        form.append('file', new Blob([md], { type: 'text/markdown' }), `${card.id}.md`)
        const response = await fetch(`${String(settings.websiteUrl).replace(/\/+$/, '')}/cards`, {
          method: 'POST',
          headers: settings.websiteToken ? { Authorization: `Bearer ${settings.websiteToken}` } : undefined,
          body: form,
          signal: AbortSignal.timeout(30000),
        })
        const body = await response.text()
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${body.slice(0, 200)}`)
        results.push({ id: card.id, ok: true, outboxPath, response: body.slice(0, 500) })
      } catch (error) {
        results.push({ id: card.id, ok: false, outboxPath, error: error?.message || String(error) })
      }
    } else {
      results.push({ id: card.id, ok: true, outboxPath, localOnly: true })
    }
  }
  return results
}
