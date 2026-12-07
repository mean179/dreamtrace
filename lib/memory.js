import { join } from 'node:path'
import {
  ensureDir,
  exists,
  experienceDir,
  itemsDir,
  kbEvidenceDir,
  listFiles,
  memoryDir,
  newId,
  normalizeNewlines,
  nowIso,
  parseFrontmatter,
  readText,
  removeFile,
  stateDir,
  stringifyFrontmatter,
  voiceDir,
  writeFileAtomic,
  writeJson,
} from './paths.js'

const CATEGORIES = new Set(['preference', 'decision', 'fact', 'open', 'voice', 'experience'])

function itemFromFile(path, text) {
  const parsed = parseFrontmatter(text)
  const data = parsed.data || {}
  const id = String(data.id || path.split(/[\\/]/).pop()?.replace(/\.md$/, '') || '')
  return {
    id,
    category: CATEGORIES.has(data.category) ? data.category : 'fact',
    title: String(data.title || id),
    body: String(parsed.body || '').trim(),
    quote: data.quote ? String(data.quote) : '',
    created: data.created || nowIso(),
    updated: data.updated || nowIso(),
    sourceSession: data.sourceSession || '',
    sourceSeq: Number.isFinite(data.sourceSeq) ? data.sourceSeq : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    path,
  }
}

export async function listMemory(project) {
  await ensureDir(itemsDir(project.canonical))
  await ensureDir(voiceDir(project.canonical))
  const files = [
    ...await listFiles(itemsDir(project.canonical), '.md'),
    ...await listFiles(voiceDir(project.canonical), '.md'),
    ...await listFiles(experienceDir(project.canonical), '.md'),
  ]
  const out = []
  for (const path of files) {
    try {
      out.push(itemFromFile(path, await readText(path)))
    } catch {
      // skip an unreadable file; do not fail the whole panel
    }
  }
  return out.sort((a, b) => String(b.updated).localeCompare(String(a.updated)))
}

export async function listItems(project) {
  return (await listMemory(project)).filter(item => item.category !== 'voice')
}

export async function saveMemoryItem(project, input) {
  const category = CATEGORIES.has(input.category) ? input.category : 'fact'
  const id = String(input.id || newId(category === 'voice' ? 'voice' : 'mem')).replace(/[^a-zA-Z0-9_-]/g, '')
  const title = String(input.title || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120)
  const body = normalizeNewlines(String(input.body || '')).trim().slice(0, 4000)
  if (!title || !body) throw new Error('记忆标题和正文不能为空')
  const now = nowIso()
  const existing = (await listMemory(project)).find(item => item.id === id)
  const record = {
    id,
    category,
    title,
    body,
    quote: normalizeNewlines(String(input.quote || '')).trim().slice(0, 1200),
    created: existing?.created || now,
    updated: now,
    sourceSession: String(input.sourceSession || existing?.sourceSession || ''),
    sourceSeq: Number.isFinite(input.sourceSeq) ? input.sourceSeq : existing?.sourceSeq,
    tags: Array.isArray(input.tags) ? input.tags.map(String).slice(0, 12) : existing?.tags || [],
  }
  const dir = category === 'voice'
    ? voiceDir(project.canonical)
    : category === 'experience'
      ? experienceDir(project.canonical)
      : itemsDir(project.canonical)
  await ensureDir(dir)
  const path = join(dir, `${id}.md`)
  const frontmatter = {
    id: record.id,
    category: record.category,
    title: record.title,
    created: record.created,
    updated: record.updated,
    sourceSession: record.sourceSession,
    sourceSeq: record.sourceSeq,
    tags: record.tags,
    quote: record.quote,
  }
  await writeFileAtomic(path, stringifyFrontmatter(frontmatter, `${body}\n`))
  if (category !== 'voice') await rebuildIndex(project)
  return { ...record, path }
}

export async function deleteMemoryItem(project, id) {
  let removed = false
  for (const dir of [itemsDir(project.canonical), voiceDir(project.canonical), experienceDir(project.canonical)]) {
    const path = join(dir, `${id}.md`)
    try {
      if (await exists(path)) {
        await removeFile(path)
        removed = true
      }
    } catch {
      // not found in this directory
    }
  }
  if (removed) await rebuildIndex(project)
  return removed
}

export async function rebuildIndex(project) {
  await ensureDir(memoryDir(project.canonical))
  const items = await listItems(project)
  const groups = {
    preference: '偏好',
    decision: '决定',
    fact: '事实',
    open: '未完成',
    experience: '经历',
  }
  const lines = ['# Project Memory', '']
  for (const [category, label] of Object.entries(groups)) {
    const group = items.filter(item => item.category === category)
    if (group.length === 0) continue
    lines.push(`## ${label}`)
    for (const item of group.slice(0, 80)) {
      const summary = item.body.replace(/\s+/g, ' ').slice(0, 100)
      lines.push(`- [${item.title}](items/${item.id}.md) — ${summary}`)
    }
    lines.push('')
  }
  if (items.length === 0) lines.push('_还没有项目记忆。_', '')
  const text = `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`
  await writeFileAtomic(join(memoryDir(project.canonical), 'MEMORY.md'), text)
  return text
}

export async function readIndex(project) {
  return readText(join(memoryDir(project.canonical), 'MEMORY.md'))
}

export async function memoryBoot(project, budgetChars = 4000) {
  const index = await readIndex(project)
  if (!index) return ''
  const items = (await listItems(project))
    .filter(item => item.category !== 'voice')
    .slice(0, 12)
  const lines = [
    '<project-memory>',
    `项目：${project.meta?.title || project.canonical}`,
    '以下是当前工作区的私有记忆索引；细节需要时用 memory_search 或读取 memory/ 文件。',
    '',
    index.trim(),
  ]
  if (items.length > 0) {
    lines.push('', '高价值条目：')
    for (const item of items) {
      const body = item.body.replace(/\s+/g, ' ').slice(0, 160)
      lines.push(`- [${item.category}] ${item.title}：${body}`)
    }
  }
  lines.push('</project-memory>')
  const text = lines.join('\n')
  return text.length > budgetChars ? `${text.slice(0, Math.max(0, budgetChars - 20))}\n…\n</project-memory>` : text
}

export async function searchMemory(project, query, category, limit = 10) {
  const q = String(query || '').trim().toLowerCase()
  const terms = q.split(/\s+/).filter(Boolean)
  const all = (await listMemory(project)).filter(item => !category || item.category === category)
  const scored = all.map(item => {
    const haystack = `${item.title}\n${item.body}\n${item.quote}\n${item.tags.join(' ')}`.toLowerCase()
    let score = 0
    if (!q) score = 1
    else {
      for (const term of terms) {
        if (item.title.toLowerCase().includes(term)) score += 8
        else if (haystack.includes(term)) score += 3
      }
    }
    return { item, score }
  })
  return scored
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || String(b.item.updated).localeCompare(String(a.item.updated)))
    .slice(0, Math.max(1, Math.min(50, limit)))
    .map(entry => entry.item)
}

export async function writeKbEvidence(project, payload) {
  await ensureDir(kbEvidenceDir(project.canonical))
  const id = newId('kb')
  const path = join(kbEvidenceDir(project.canonical), `${id}.md`)
  const frontmatter = {
    id,
    created: nowIso(),
    query: String(payload.query || ''),
    knowledgeBaseId: String(payload.knowledgeBaseId || ''),
    sources: Array.isArray(payload.sources) ? payload.sources.slice(0, 12) : [],
  }
  await writeFileAtomic(path, stringifyFrontmatter(frontmatter, `${String(payload.text || '')}\n`))
  return path
}

export async function memoryCounts(project) {
  const items = await listMemory(project)
  const counts = { preference: 0, decision: 0, fact: 0, open: 0, voice: 0, experience: 0 }
  for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1
  const voiceChars = items
    .filter(item => item.category === 'voice' && String(item.quote || '').trim())
    .reduce((total, item) => total + String(item.quote).length, 0)
  let lastCapture = ''
  const state = await readText(join(stateDir(project.canonical), 'capture.json'))
  try { lastCapture = JSON.parse(state).lastCaptureAt || '' } catch { /* ignore */ }
  return { ...counts, voiceChars, total: items.length, lastCaptureAt: lastCapture }
}

export async function saveCaptureState(project, patch) {
  await ensureDir(stateDir(project.canonical))
  const path = join(stateDir(project.canonical), 'capture.json')
  let current = {}
  try { current = JSON.parse(await readText(path)) } catch { current = {} }
  const next = { ...current, ...(patch || {}) }
  await writeJson(path, next)
  return next
}
