import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureDir, exists, kbEvidenceDir, listFiles, nowIso, readText, slugify, writeFileAtomic } from './paths.js'
import { listWorkspaces, projectForPath, bindKnowledgeBase, listProjectRecords, updateProject } from './project.js'
import { memoryCounts, searchMemory, listItems } from './memory.js'
import { dreamProject } from './dream.js'
import { cardById, saveMineCard, importCard, listCards, deleteCard, publishCards, parseCardMd } from './cards.js'
import { createRoom, getRoom, listRooms, runRoom, saveRoom } from './rooms.js'
import { getSettings, publicSettings, saveSettings, setZhihuSecret, zhihuSecretStatus, getZhihuSecret, listModelChoices, resolveUtilityRoute } from './settings.js'
import { listKnowledgeBases } from './kb.js'
import { compileCardFields, createPersona, loadPersona, listPersonas, personaDream, rollbackPersona, listEncounters, normalizeOwnerZhihuId, deletePersona, savePersona, savePersonaSources, loadPersonaSources, serializeCardFields } from './persona.js'
import { listOwnContents, buildDomainBrief, formatCorpusBundle } from './zhihu-content.js'

const ASSET_DIR = fileURLToPath(new URL('../assets/', import.meta.url))
const ASSETS = new Set(['bg-knowledge.jpg', 'bg-mine.jpg', 'bg-imported.jpg', 'bg-rooms.jpg'])

async function serveAsset(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405)
    res.end()
    return
  }
  let name
  try {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname
    const prefix = '/dreamtrace/assets/'
    if (!pathname.startsWith(prefix)) throw new Error('not a DreamTrace asset')
    name = decodeURIComponent(pathname.slice(prefix.length))
  } catch {
    res.writeHead(404)
    res.end()
    return
  }
  if (!ASSETS.has(name)) {
    res.writeHead(404)
    res.end()
    return
  }
  try {
    const bytes = await readFile(join(ASSET_DIR, name))
    res.writeHead(200, {
      'Content-Type': 'image/jpeg',
      'Content-Length': bytes.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
    if (req.method === 'HEAD') res.end()
    else res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end()
  }
}

function sendJson(res, status, value) {
  if (res.writableEnded) return
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 4 * 1024 * 1024) throw new Error('请求体超过 4MB')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('请求体不是合法 JSON')
  }
}

function publicCard(card) {
  return {
    id: card.id,
    kind: card.kind,
    title: card.title,
    intro: card.intro,
    zhihuId: card.zhihuId,
    text: card.text,
    path: card.path,
  }
}

function personaSummary(persona) {
  return {
    id: persona.id,
    title: persona.fields.title,
    intro: persona.fields.intro,
    ownerZhihuId: persona.fields.zhihuId,
    version: persona.meta.version || 1,
    sourceProject: persona.meta.sourceProject || null,
    activeInProject: persona.meta.activeInProject !== false,
    showOwnerInRooms: persona.meta.showOwnerInRooms !== false,
    autoUpdate: persona.meta.autoUpdate !== false,
    kbStyle: persona.meta.kbStyle === true,
    seed: persona.meta.seed || null,
    updatedAt: persona.meta.updatedAt,
    lastDreamAt: persona.meta.lastDreamAt || null,
    traits: persona.state.traits,
    interests: persona.state.interests || [],
    relationships: persona.state.relationships || [],
  }
}

async function latestKbEvidenceFor(project) {
  if (!project?.canonical) return ''
  const files = (await listFiles(kbEvidenceDir(project.canonical), '.md')).slice(-2)
  const parts = []
  for (const path of files) {
    const text = await readText(path)
    if (text) parts.push(text.slice(0, 3000))
  }
  return parts.join('\n\n').slice(0, 6000)
}

function sourcesToCorpusText(sources) {
  return formatCorpusBundle(sources, { maxChars: 6000 })
}

function personaDetail(persona) {
  return {
    ...personaSummary(persona),
    prompt: persona.fields.prompt,
    state: persona.state,
    meta: persona.meta,
  }
}

async function projectStats() {
  const records = await listProjectRecords()
  const out = []
  for (const meta of records.slice(0, 30)) {
    try {
      const project = await projectForPathFromMeta(meta)
      if (!project) continue
      out.push({
        rootPath: meta.rootPath,
        title: meta.title,
        workspaceId: meta.workspaceId,
        knowledgeBase: meta.knowledgeBase || null,
        persona: meta.persona || null,
        lastDreamAt: meta.lastDreamAt || null,
        counts: await memoryCounts(project),
      })
    } catch {
      // skip a broken project record
    }
  }
  return out
}

async function projectForPathFromMeta(meta) {
  const { ensureProject } = await import('./project.js')
  if (!meta?.rootPath) return undefined
  return ensureProject({ get: () => undefined }, meta.rootPath, { id: meta.workspaceId, title: meta.title })
}

async function handleApi(ctx, req, res) {
  let body
  try {
    body = req.method === 'POST' ? await readJsonBody(req) : {}
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error?.message || String(error) })
    return
  }
  const action = String(body.action || 'state')
  try {
    switch (action) {
      case 'state': {
        const settings = await getSettings()
        const [workspaces, projects, mine, imported, rooms, models, utility, personas, encounters] = await Promise.all([
          listWorkspaces(ctx),
          projectStats(),
          listCards('mine'),
          listCards('imported'),
          listRooms(),
          listModelChoices(ctx),
          resolveUtilityRoute(ctx),
          listPersonas(),
          listEncounters(),
        ])
        sendJson(res, 200, {
          ok: true,
          settings: publicSettings(settings),
          secret: await zhihuSecretStatus(ctx),
          utility: utility || null,
          models,
          workspaces,
          projects,
          cards: { mine: mine.cards.map(publicCard), imported: imported.cards.map(publicCard), errors: [...mine.errors, ...imported.errors] },
          personas: personas.map(personaSummary),
          rooms,
          encounters,
        })
        return
      }
      case 'save-settings': {
        const patch = body.patch && typeof body.patch === 'object' ? body.patch : {}
        const allowed = {}
        for (const key of ['utilityProvider', 'utilityModel', 'autoCapture', 'autoDream', 'websiteUrl', 'zhihuId', 'dreamIntervalHours', 'dreamMinSessions', 'snapshotTokenBudget']) {
          if (!(key in patch)) continue
          allowed[key] = key === 'zhihuId'
            ? String(patch[key] == null ? '' : patch[key]).trim().slice(0, 500)
            : patch[key]
        }
        const settings = await saveSettings(allowed)
        sendJson(res, 200, { ok: true, settings: publicSettings(settings) })
        return
      }
      case 'create-persona': {
        if (!body.workspacePath) throw new Error('请选择工作区')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        const settings = await getSettings()
        const owner = normalizeOwnerZhihuId(body.ownerZhihuId || settings.zhihuId || '')
        const persona = await createPersona({
          name: body.name || '小鲸',
          ownerZhihuId: owner,
          sourceProject: project,
        })
        await updateProject(ctx, project.canonical, {
          persona: { enabled: true, activeCardId: persona.id },
        })
        if (owner && owner !== settings.zhihuId) await saveSettings({ zhihuId: owner })
        sendJson(res, 200, { ok: true, persona: personaDetail(persona) })
        return
      }
      case 'export-card': {
        const id = String(body.id || '')
        let fields
        let version = 1
        const persona = await loadPersona(id)
        if (persona) {
          fields = compileCardFields(persona.state, persona.meta.ownerZhihuId)
          version = Number(persona.meta.version) || 1
        } else {
          const card = await cardById('mine', id)
          if (!card) throw new Error('找不到这张卡片')
          fields = { title: card.title, intro: card.intro, zhihuId: card.zhihuId, prompt: card.prompt }
        }
        const text = serializeCardFields(fields)
        const dir = join(homedir(), 'Downloads')
        await ensureDir(dir)
        const stem = `dreamtrace-${slugify(fields.title || 'card', 40) || 'card'}-v${version}`
        let target = join(dir, `${stem}.md`)
        let suffix = 1
        while (await exists(target)) {
          target = join(dir, `${stem}-${suffix}.md`)
          suffix += 1
        }
        await writeFileAtomic(target, text)
        sendJson(res, 200, {
          ok: true,
          path: target,
          filename: basename(target),
          bytes: Buffer.byteLength(text),
          version,
        })
        return
      }
      case 'get-persona': {
        const persona = await loadPersona(body.id)
        if (!persona) throw new Error('找不到这只鲸鱼娘')
        sendJson(res, 200, { ok: true, persona: personaDetail(persona) })
        return
      }
      case 'update-persona': {
        const persona = await loadPersona(body.id)
        if (!persona) throw new Error('找不到这只鲸鱼娘')
        if (body.name) persona.state.identity.name = String(body.name).replace(/[\r\n]+/g, ' ').trim().slice(0, 20) || '小鲸'
        if (body.ownerZhihuId !== undefined) persona.meta.ownerZhihuId = normalizeOwnerZhihuId(body.ownerZhihuId)
        if (typeof body.showOwnerInRooms === 'boolean') persona.meta.showOwnerInRooms = body.showOwnerInRooms
        if (typeof body.autoUpdate === 'boolean') persona.meta.autoUpdate = body.autoUpdate
        if (typeof body.kbStyle === 'boolean') persona.meta.kbStyle = body.kbStyle
        const saved = await savePersona(persona, { reason: 'manual-update' })
        sendJson(res, 200, { ok: true, persona: personaDetail(saved) })
        return
      }
      case 'set-active-persona': {
        if (!body.workspacePath) throw new Error('请选择工作区')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        const cardId = body.cardId ? String(body.cardId) : null
        const enabled = body.enabled !== false && Boolean(cardId)
        await updateProject(ctx, project.canonical, {
          persona: enabled ? { enabled: true, activeCardId: cardId } : { enabled: false, activeCardId: null },
        })
        sendJson(res, 200, { ok: true, persona: enabled ? { enabled: true, activeCardId: cardId } : null })
        return
      }
      case 'run-persona-dream': {
        const persona = await loadPersona(body.id)
        if (!persona) throw new Error('找不到这只鲸鱼娘')
        let project
        if (persona.meta.sourceProject?.path) {
          try { project = await projectForPath(ctx, persona.meta.sourceProject.path) } catch { project = undefined }
        }
        const items = project ? (await listItems(project)).slice(-24) : []
        const transcript = body.transcript || items
          .map(item => `[user] ${item.quote || item.body}`)
          .join('\n\n')
        const sources = await loadPersonaSources(persona.id)
        const result = await personaDream(ctx, persona.id, {
          transcript: String(transcript || '').slice(0, 14000),
          kbEvidence: body.kbEvidence || await latestKbEvidenceFor(project),
          corpusText: body.corpusText || sourcesToCorpusText(sources),
          roomSummary: body.roomSummary || '',
          kbStyle: persona.meta.kbStyle === true,
        }, AbortSignal.timeout(180000))
        const fresh = await loadPersona(persona.id)
        sendJson(res, 200, {
          ok: true,
          persona: fresh ? personaDetail(fresh) : null,
          changes: result.changes || [],
          summary: result.summary || '',
        })
        return
      }
      case 'rollback-persona': {
        const result = await rollbackPersona(body.id, body.version)
        sendJson(res, 200, { ok: true, persona: personaDetail(result) })
        return
      }
      case 'sync-zhihu': {
        const persona = await loadPersona(body.id)
        if (!persona) throw new Error('找不到这只鲸鱼娘')
        const secret = await getZhihuSecret(ctx)
        if (!secret) throw new Error('请先在知识库配置知乎 Access Secret')
        if (body.mode === 'domain') {
          const brief = await buildDomainBrief(secret, body.query)
          await savePersonaSources(persona.id, 'domain', brief)
          persona.state.sources = persona.state.sources || {}
          persona.state.sources.domainBrief = { query: brief.query, createdAt: brief.createdAt, count: brief.items.length }
          await savePersona(persona, { reason: 'domain-sync' })
          sendJson(res, 200, { ok: true, mode: 'domain', query: brief.query, count: brief.items.length })
          return
        }
        const items = await listOwnContents(secret, { limit: body.limit || 50, type: body.type || 'all' })
        await savePersonaSources(persona.id, 'zhihu', { syncedAt: new Date().toISOString(), items })
        persona.state.sources = persona.state.sources || {}
        persona.state.sources.corpus = items.slice(0, 30).map(item => ({ title: item.Title, url: item.Url }))
        await savePersona(persona, { reason: 'corpus-sync' })
        sendJson(res, 200, { ok: true, mode: 'own', count: items.length })
        return
      }
      case 'set-secret': {
        const result = await setZhihuSecret(ctx, body.secret)
        let knowledgeBases = []
        let warning
        if (body.secret) {
          try {
            knowledgeBases = await listKnowledgeBases(await getZhihuSecret(ctx))
          } catch (error) {
            warning = error?.message || String(error)
          }
        }
        sendJson(res, 200, { ok: true, ...result, knowledgeBases, warning })
        return
      }
      case 'list-kbs': {
        const secret = await getZhihuSecret(ctx)
        const knowledgeBases = await listKnowledgeBases(secret)
        sendJson(res, 200, { ok: true, knowledgeBases })
        return
      }
      case 'bind-kb': {
        if (!body.workspacePath) throw new Error('缺少 workspacePath')
        const knowledgeBase = body.knowledgeBase || null
        const bound = await bindKnowledgeBase(ctx, body.workspacePath, knowledgeBase)
        sendJson(res, 200, { ok: true, knowledgeBase: bound })
        return
      }
      case 'generate-card': {
        throw new Error('旧版“模仿用户”的人设卡生成已停用；请新建一只鲸鱼娘，让她在对话里成长。')
      }
      case 'save-card': {
        if (!body.md) throw new Error('缺少卡片内容')
        const parsed = parseCardMd(body.md)
        const saved = await saveMineCard(parsed, body.id)
        sendJson(res, 200, { ok: true, card: publicCard(saved) })
        return
      }
      case 'import-card': {
        if (!body.md) throw new Error('缺少卡片内容')
        const imported = await importCard(body.md)
        sendJson(res, 200, { ok: true, card: publicCard(imported) })
        return
      }
      case 'delete-card': {
        const kind = body.kind === 'imported' ? 'imported' : 'mine'
        if (kind === 'mine') {
          const persona = await loadPersona(body.id)
          if (persona) await deletePersona(persona.id)
          else await deleteCard('mine', body.id)
        } else {
          await deleteCard('imported', body.id)
        }
        sendJson(res, 200, { ok: true })
        return
      }
      case 'publish-cards': {
        const results = await publishCards(body.ids || [])
        sendJson(res, 200, { ok: true, results })
        return
      }
      case 'memory-status': {
        if (!body.workspacePath) throw new Error('缺少 workspacePath')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        sendJson(res, 200, { ok: true, counts: await memoryCounts(project) })
        return
      }
      case 'memory-search': {
        if (!body.workspacePath) throw new Error('缺少 workspacePath')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        const items = await searchMemory(project, body.query || '', body.category, Number(body.limit) || 10)
        sendJson(res, 200, { ok: true, items })
        return
      }
      case 'run-dream': {
        if (!body.workspacePath) throw new Error('缺少 workspacePath')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        const result = await dreamProject(ctx, project, AbortSignal.timeout(180000))
        sendJson(res, 200, { ok: true, result })
        return
      }
      case 'create-room': {
        const room = await createRoom(body)
        sendJson(res, 200, { ok: true, room })
        return
      }
      case 'list-rooms': {
        sendJson(res, 200, { ok: true, rooms: await listRooms() })
        return
      }
      case 'get-room': {
        const room = await getRoom(body.id)
        sendJson(res, room ? 200 : 404, room ? { ok: true, room } : { ok: false, error: '房间不存在' })
        return
      }
      case 'replace-room-card': {
        const room = await getRoom(body.roomId)
        if (!room) throw new Error('房间不存在')
        if (room.status === 'running') throw new Error('房间正在对话，不能更换卡片')
        if (body.role && body.role !== 'other') throw new Error('目前只支持更换对方卡片')
        const card = await cardById('imported', body.cardId)
        if (!card) throw new Error('找不到这张导入卡')
        if (card.id === room.otherCardId) {
          sendJson(res, 200, { ok: true, changed: false, ownerChanged: false, room })
          return
        }
        const now = nowIso()
        const previousOwnerZhihuId = room.otherOwnerZhihuId || ''
        const history = Array.isArray(room.otherCardHistory) ? room.otherCardHistory : []
        history.push({
          at: now,
          fromCardId: room.otherCardId || '',
          toCardId: card.id,
          fromTitle: room.otherTitle || '',
          toTitle: card.title || '',
          fromOwnerZhihuId: previousOwnerZhihuId,
          toOwnerZhihuId: card.zhihuId || '',
        })
        room.otherCardId = card.id
        room.otherTitle = card.title
        room.otherOwnerZhihuId = card.zhihuId || ''
        room.otherCardHistory = history.slice(-20)
        room.otherCardUpdatedAt = now
        if (room.social) {
          room.social = { ...room.social, ownerB: normalizeOwnerZhihuId(card.zhihuId) }
        }
        await saveRoom(room)
        sendJson(res, 200, {
          ok: true,
          changed: true,
          ownerChanged: normalizeOwnerZhihuId(previousOwnerZhihuId) !== normalizeOwnerZhihuId(card.zhihuId),
          previousOwnerZhihuId,
          room,
        })
        return
      }
      case 'update-project-note': {
        if (!body.workspacePath) throw new Error('缺少 workspacePath')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        await updateProject(ctx, project.canonical, { title: body.title })
        sendJson(res, 200, { ok: true })
        return
      }
      default:
        sendJson(res, 404, { ok: false, error: `未知 action: ${action}` })
    }
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error?.message || String(error) })
  }
}

async function handleRoomStream(ctx, req, res) {
  let body
  try {
    body = await readJsonBody(req)
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error?.message || String(error) })
    return
  }
  const controller = new AbortController()
  req.on('close', () => controller.abort())
  res.on('close', () => controller.abort())
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  const writeEvent = event => {
    if (res.writableEnded || res.destroyed) return
    res.write(`data: ${JSON.stringify(event)}\n\n`)
  }
  try {
    let room
    if (body.action === 'continue') {
      room = await getRoom(body.roomId)
      if (!room) throw new Error('房间不存在')
      await runRoom(ctx, room.id, { additionalTurns: Number(body.additionalTurns) || 4, signal: controller.signal, onEvent: writeEvent })
    } else {
      room = await createRoom({
        myCardId: body.myCardId,
        otherCardId: body.otherCardId,
        scenario: body.scenario,
        turns: body.turns,
      })
      writeEvent({ type: 'room', room })
      await runRoom(ctx, room.id, { additionalTurns: room.turnLimit, signal: controller.signal, onEvent: writeEvent })
    }
  } catch (error) {
    writeEvent({ type: 'error', message: error?.message || String(error) })
  } finally {
    if (!res.writableEnded) res.end()
  }
}

export function registerApiRoutes(ctx, child) {
  const web = child.webServer || (typeof child.get === 'function' ? child.get('webServer') : undefined)
  if (!web?.register) {
    ctx.logger?.warn?.('[dreamtrace] webServer is unavailable; the DreamTrace panel cannot reach the Host API')
    return
  }
  child.effect(() => web.register({
    kind: 'exact',
    path: '/dreamtrace/api',
    handler: (req, res) => handleApi(ctx, req, res),
  }), 'dreamtrace: api route')
  child.effect(() => web.register({
    kind: 'exact',
    path: '/dreamtrace/api/room/stream',
    handler: (req, res) => handleRoomStream(ctx, req, res),
  }), 'dreamtrace: room stream route')
  child.effect(() => web.register({
    kind: 'prefix',
    path: '/dreamtrace/assets',
    handler: serveAsset,
  }), 'dreamtrace: background assets')
}
