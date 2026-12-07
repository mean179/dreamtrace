import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listWorkspaces, projectForPath, bindKnowledgeBase, listProjectRecords, updateProject } from './project.js'
import { memoryCounts, searchMemory } from './memory.js'
import { dreamProject } from './dream.js'
import { generateCard, saveMineCard, importCard, listCards, deleteCard, publishCards, parseCardMd } from './cards.js'
import { createRoom, getRoom, listRooms, runRoom } from './rooms.js'
import { getSettings, publicSettings, saveSettings, setZhihuSecret, zhihuSecretStatus, getZhihuSecret, listModelChoices, resolveUtilityRoute } from './settings.js'
import { listKnowledgeBases } from './kb.js'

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
        const [workspaces, projects, mine, imported, rooms, models, utility] = await Promise.all([
          listWorkspaces(ctx),
          projectStats(),
          listCards('mine'),
          listCards('imported'),
          listRooms(),
          listModelChoices(ctx),
          resolveUtilityRoute(ctx),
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
          rooms,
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
        if (!body.workspacePath) throw new Error('请选择工作区')
        const project = await projectForPath(ctx, body.workspacePath)
        if (!project) throw new Error('无法解析该工作区')
        const generated = await generateCard(ctx, project, body.zhihuId, AbortSignal.timeout(180000))
        sendJson(res, 200, { ok: true, md: generated.md, card: generated.card, attempts: generated.attempts, evidence: generated.evidence, warning: generated.warning })
        return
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
        await deleteCard(body.kind === 'imported' ? 'imported' : 'mine', body.id)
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
