import { listItems, saveMemoryItem, deleteMemoryItem, rebuildIndex } from './memory.js'
import { consolidateMemory } from './llm.js'
import { updateProject } from './project.js'
import { nowIso } from './paths.js'

export async function dreamProject(ctx, project, signal) {
  const items = (await listItems(project)).filter(item => item.category !== 'voice')
  if (items.length < 2) {
    return { ok: true, skipped: true, message: '记忆太少，暂时不需要整理。' }
  }
  const payload = items.map(item => ({
    id: item.id,
    category: item.category,
    title: item.title,
    body: item.body,
    quote: item.quote,
  }))
  const result = await consolidateMemory(ctx, JSON.stringify(payload, null, 2), signal)
  let upserted = 0
  let closed = 0
  let archived = 0
  for (const item of Array.isArray(result.items) ? result.items : []) {
    if (!item?.title || !item?.body) continue
    const existing = item.id ? items.find(entry => entry.id === item.id) : undefined
    if (existing?.category === 'voice') continue
    await saveMemoryItem(project, {
      id: existing?.id,
      category: ['preference', 'decision', 'fact', 'open'].includes(item.category) ? item.category : 'fact',
      title: item.title,
      body: item.body,
      quote: item.quote || existing?.quote || '',
      sourceSession: existing?.sourceSession,
      sourceSeq: existing?.sourceSeq,
      tags: existing?.tags,
    })
    upserted += 1
  }
  for (const id of Array.isArray(result.close) ? result.close : []) {
    const existing = items.find(entry => entry.id === id)
    if (!existing || existing.category !== 'open') continue
    await saveMemoryItem(project, {
      ...existing,
      category: 'decision',
      body: `${existing.body}\n\n（已完成）`,
    })
    closed += 1
  }
  for (const id of Array.isArray(result.archive) ? result.archive : []) {
    if (await deleteMemoryItem(project, String(id))) archived += 1
  }
  await rebuildIndex(project)
  await updateProject(ctx, project.canonical, { lastDreamAt: nowIso() })
  return { ok: true, upserted, closed, archived }
}
