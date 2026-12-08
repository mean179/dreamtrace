import { join } from 'node:path'
import {
  ensureDir,
  listFiles,
  newId,
  nowIso,
  readJson,
  roomsDir,
  writeJson,
} from './paths.js'
import { cardById } from './cards.js'
import { roomMessages, roomSystem, roomTurn, summarizeRoomText } from './llm.js'
import { loadPersona, personaDream, recordRoomExperience } from './persona.js'
import { projectForPath } from './project.js'
import { listItems, saveMemoryItem } from './memory.js'

function roomPath(id) {
  return join(roomsDir(), `${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}.json`)
}

async function roomCard(kind, id) {
  const card = await cardById(kind, id)
  if (!card || kind !== 'mine') return card
  const persona = await loadPersona(id).catch(() => undefined)
  if (!persona) return card
  return {
    ...card,
    title: persona.fields.title,
    intro: persona.fields.intro,
    zhihuId: persona.fields.zhihuId,
    prompt: persona.fields.prompt,
  }
}

export async function createRoom({ myCardId, otherCardId, scenario, turns }) {
  const myCard = await roomCard('mine', myCardId)
  const otherCard = await roomCard('imported', otherCardId)
  if (!myCard) throw new Error('找不到我的鲸鱼娘')
  if (!otherCard) throw new Error('找不到导入的对方卡片')
  const room = {
    id: newId('room'),
    myCardId: myCard.id,
    otherCardId: otherCard.id,
    myTitle: myCard.title,
    otherTitle: otherCard.title,
    myOwnerZhihuId: myCard.zhihuId || '',
    otherOwnerZhihuId: otherCard.zhihuId || '',
    scenario: String(scenario || '').trim().slice(0, 500),
    messages: [],
    status: 'ready',
    turnLimit: Math.max(1, Math.min(40, Number(turns) || 8)),
    turnsDone: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  await ensureDir(roomsDir())
  await writeJson(roomPath(room.id), room)
  return room
}

export async function getRoom(id) {
  return readJson(roomPath(id), undefined)
}

export async function saveRoom(room) {
  room.updatedAt = nowIso()
  await writeJson(roomPath(room.id), room)
  return room
}

export async function listRooms() {
  await ensureDir(roomsDir())
  const rooms = []
  for (const path of await listFiles(roomsDir(), '.json')) {
    const room = await readJson(path, undefined)
    if (room?.id) rooms.push({
      id: room.id,
      myTitle: room.myTitle,
      otherTitle: room.otherTitle,
      myOwnerZhihuId: room.myOwnerZhihuId || '',
      otherOwnerZhihuId: room.otherOwnerZhihuId || '',
      status: room.status,
      turnsDone: room.turnsDone || 0,
      turnLimit: room.turnLimit || 0,
      experienceSaved: Boolean(room.experienceSaved),
      summary: room.summary || '',
      summaryUpdatedAt: room.summaryUpdatedAt || '',
      summaryVersion: Number(room.summaryVersion) || 0,
      otherCardUpdatedAt: room.otherCardUpdatedAt || '',
      updatedAt: room.updatedAt,
    })
  }
  return rooms.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export async function finalizeRoom(ctx, roomId, signal) {
  const room = await getRoom(roomId)
  if (!room) return undefined
  const messageCount = (room.messages || []).length
  if (messageCount < 4) return undefined
  if (room.experienceSaved && room.summary && (room.summaryMessageCount == null || Number(room.summaryMessageCount) === messageCount)) return undefined
  let summary
  try {
    summary = await summarizeRoomText(ctx, room, signal)
  } catch (error) {
    room.experienceError = error?.message || String(error)
    await saveRoom(room)
    return undefined
  }
  const text = String(summary?.summary || '').trim()
  if (!text) return undefined
  const myCard = await cardById('mine', room.myCardId)
  const otherCard = await cardById('imported', room.otherCardId)
  const myPersona = await loadPersona(room.myCardId).catch(() => undefined)
  const ownerA = myCard?.zhihuId || room.myOwnerZhihuId || ''
  const ownerB = otherCard?.zhihuId || room.otherOwnerZhihuId || ''
  const showOwnerLinks = myPersona?.meta?.showOwnerInRooms !== false
  const previousSummary = room.summary
  const previousSummaryCardId = room.summaryOtherCardId || room.otherCardId
  const previousSummaryOwner = room.summaryOtherOwnerZhihuId || room.otherOwnerZhihuId || ''
  const summaryVersion = (Number(room.summaryVersion) || (previousSummary ? 1 : 0)) + 1

  try {
    if (myPersona?.meta?.sourceProject?.path) {
      const project = await projectForPath(ctx, myPersona.meta.sourceProject.path)
      if (project) {
        const existing = (await listItems(project)).find(item => item.category === 'experience' && item.sourceSession === `room:${room.id}`)
        await saveMemoryItem(project, {
          id: existing?.id || `mem_room_${room.id}`,
          category: 'experience',
          title: `与${room.otherTitle || '另一位鲸鱼娘'}的相遇`,
          body: text.slice(0, 4000),
          quote: String(summary?.quotes?.[0]?.text || `房间 ${room.id}`).slice(0, 300),
          sourceSession: `room:${room.id}`,
        })
      }
    }
    await recordRoomExperience({
      room,
      summary: text,
      myCardId: room.myCardId,
      otherCardId: room.otherCardId,
      ownerA,
      ownerB,
      showOwnerLinks,
      version: summaryVersion,
    })
    if (previousSummary && previousSummary !== text) {
      const history = Array.isArray(room.summaryHistory) ? room.summaryHistory : []
      history.push({
        at: room.summaryUpdatedAt || room.updatedAt,
        version: Number(room.summaryVersion) || 1,
        summary: previousSummary,
        otherCardId: previousSummaryCardId,
        otherOwnerZhihuId: previousSummaryOwner,
      })
      room.summaryHistory = history.slice(-20)
    }
    room.experienceSaved = true
    room.summary = text
    room.summaryVersion = summaryVersion
    room.summaryMessageCount = messageCount
    room.summaryUpdatedAt = nowIso()
    room.summaryOtherCardId = room.otherCardId
    room.summaryOtherOwnerZhihuId = room.otherOwnerZhihuId || ''
    room.social = { ownerA, ownerB, showOwnerLinks }
    delete room.experienceError
    await saveRoom(room)
    if (myPersona) {
      await personaDream(ctx, myPersona.id, {
        transcript: (room.messages || []).map(message => `[${message.title || message.roleId}] ${message.text}`).join('\n\n').slice(0, 14000),
        roomSummary: text,
      }, AbortSignal.timeout(120000)).catch(() => undefined)
    }
    return summary
  } catch (error) {
    room.experienceError = error?.message || String(error)
    await saveRoom(room)
    return undefined
  }
}

export async function runRoom(ctx, roomId, { additionalTurns = 0, signal, onEvent } = {}) {
  const room = await getRoom(roomId)
  if (!room) throw new Error('房间不存在')
  const myCard = await roomCard('mine', room.myCardId)
  const otherCard = await roomCard('imported', room.otherCardId)
  if (!myCard || !otherCard) throw new Error('房间使用的卡片已被删除')
  if (room.summary && room.summaryMessageCount == null) {
    room.summaryMessageCount = room.messages.length
    await saveRoom(room)
  }
  const target = room.messages.length + Math.max(1, Number(additionalTurns) || room.turnLimit)
  room.status = 'running'
  delete room.error
  await saveRoom(room)
  onEvent?.({ type: 'start', room })

  try {
    while (room.messages.length < target) {
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
      const isMine = room.messages.length % 2 === 0
      const roleCard = isMine ? myCard : otherCard
      const otherCardForTurn = isMine ? otherCard : myCard
      const roleId = isMine ? 'mine' : 'other'
      const index = room.messages.length + 1
      onEvent?.({ type: 'turn-start', roleId, title: roleCard.title, index, total: target })
      let text = ''
      const history = roomMessages(room, roleId)
      const turnMessages = history.length > 0
        ? history
        : [{ role: 'user', text: room.scenario ? `场景：${room.scenario}\n请先开口，和对方打个招呼。` : '请先开口，和对方打个招呼。' }]
      const answer = await roomTurn(ctx, {
        system: roomSystem(roleCard, otherCardForTurn, room.scenario),
        messages: turnMessages,
        signal,
        maxTokens: 320,
        onDelta: delta => {
          text += delta
          onEvent?.({ type: 'delta', roleId, title: roleCard.title, index, delta })
        },
      })
      const finalText = String(answer || text).trim()
      if (!finalText) throw new Error('模型没有返回内容')
      room.messages.push({
        roleId,
        title: roleCard.title,
        text: finalText,
        at: nowIso(),
      })
      room.turnsDone = room.messages.length
      room.turnLimit = Math.max(room.turnLimit, room.messages.length + 4)
      await saveRoom(room)
      onEvent?.({ type: 'turn-end', roleId, title: roleCard.title, index, text: finalText })
    }
    room.status = 'done'
    delete room.error
    await saveRoom(room)
    onEvent?.({ type: 'done', room })
    const summary = await finalizeRoom(ctx, room.id, AbortSignal.timeout(120000))
    if (summary) onEvent?.({ type: 'experience', summary, room: await getRoom(room.id) })
    return room
  } catch (error) {
    room.status = signal?.aborted ? 'stopped' : 'error'
    room.error = error?.message || String(error)
    await saveRoom(room)
    onEvent?.({ type: 'error', message: room.error, room })
    if ((room.messages || []).length >= 4) {
      const summary = await finalizeRoom(ctx, room.id, AbortSignal.timeout(120000))
      if (summary) onEvent?.({ type: 'experience', summary, room: await getRoom(room.id) })
    }
    throw error
  }
}
