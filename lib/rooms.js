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
import { roomMessages, roomSystem, roomTurn } from './llm.js'

function roomPath(id) {
  return join(roomsDir(), `${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}.json`)
}

export async function createRoom({ myCardId, otherCardId, scenario, turns }) {
  const myCard = await cardById('mine', myCardId)
  const otherCard = await cardById('imported', otherCardId)
  if (!myCard) throw new Error('找不到我的卡片')
  if (!otherCard) throw new Error('找不到导入的对方卡片')
  const room = {
    id: newId('room'),
    myCardId: myCard.id,
    otherCardId: otherCard.id,
    myTitle: myCard.title,
    otherTitle: otherCard.title,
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
      status: room.status,
      turnsDone: room.turnsDone || 0,
      turnLimit: room.turnLimit || 0,
      updatedAt: room.updatedAt,
    })
  }
  return rooms.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export async function runRoom(ctx, roomId, { additionalTurns = 0, signal, onEvent } = {}) {
  const room = await getRoom(roomId)
  if (!room) throw new Error('房间不存在')
  const myCard = await cardById('mine', room.myCardId)
  const otherCard = await cardById('imported', room.otherCardId)
  if (!myCard || !otherCard) throw new Error('房间使用的卡片已被删除')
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
    return room
  } catch (error) {
    room.status = signal?.aborted ? 'stopped' : 'error'
    room.error = error?.message || String(error)
    await saveRoom(room)
    onEvent?.({ type: 'error', message: room.error, room })
    throw error
  }
}
