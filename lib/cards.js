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
