import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { chmod, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'

export function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

export function dreamtraceRoot() {
  return join(dshHome(), 'dreamtrace')
}

export function legacyEchoRoot() {
  return join(dshHome(), 'echo')
}

export function projectsRoot() {
  return join(dshHome(), 'projects')
}

export function cardsRoot() {
  return join(dshHome(), 'persona-cards')
}

export function mineCardsDir() {
  return join(cardsRoot(), 'mine')
}

export function importedCardsDir() {
  return join(cardsRoot(), 'imported')
}

export function outboxDir() {
  return join(cardsRoot(), 'outbox')
}

export function roomsDir() {
  return join(cardsRoot(), 'rooms')
}

export function encountersDir() {
  return join(cardsRoot(), 'encounters')
}

export function personaMetaDir() {
  return join(cardsRoot(), 'meta')
}

export function personaStateDir() {
  return join(cardsRoot(), 'state')
}

export function personaVersionsDir(cardId) {
  return join(cardsRoot(), 'versions', String(cardId || '').replace(/[^a-zA-Z0-9_-]/g, ''))
}

export function personaJournalDir(cardId) {
  return join(cardsRoot(), 'journal', String(cardId || '').replace(/[^a-zA-Z0-9_-]/g, ''))
}

export function personaSourcesDir(cardId) {
  return join(cardsRoot(), 'sources', String(cardId || '').replace(/[^a-zA-Z0-9_-]/g, ''))
}

export function experienceDir(canonicalPath) {
  return join(memoryDir(canonicalPath), 'experience')
}

export function settingsFile() {
  return join(dreamtraceRoot(), 'settings.json')
}

export function legacySettingsFile() {
  return join(legacyEchoRoot(), 'settings.json')
}

export function sha1(text) {
  return createHash('sha1').update(text).digest('hex')
}

export function shortHash(text, length = 8) {
  return sha1(text).slice(0, length)
}

export function slugify(text, max = 40) {
  const value = String(text || '')
    .trim()
    .replace(/[/\\:*?"<>|\s]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '')
  return value || 'project'
}

export function projectDirName(canonicalPath) {
  return `${slugify(basename(canonicalPath))}-${shortHash(canonicalPath)}`
}

export function projectDir(canonicalPath) {
  return join(projectsRoot(), projectDirName(canonicalPath))
}

export function projectFile(canonicalPath) {
  return join(projectDir(canonicalPath), 'project.json')
}

export function memoryDir(canonicalPath) {
  return join(projectDir(canonicalPath), 'memory')
}

export function itemsDir(canonicalPath) {
  return join(memoryDir(canonicalPath), 'items')
}

export function voiceDir(canonicalPath) {
  return join(memoryDir(canonicalPath), 'voice')
}

export function kbEvidenceDir(canonicalPath) {
  return join(memoryDir(canonicalPath), 'kb-evidence')
}

export function stateDir(canonicalPath) {
  return join(memoryDir(canonicalPath), '.state')
}

export function nowIso() {
  return new Date().toISOString()
}

export function newId(prefix = 'mem') {
  return `${prefix}_${Date.now().toString(36)}_${randomUUID().slice(0, 8)}`
}

export async function ensureDir(path) {
  await mkdir(path, { recursive: true, mode: 0o700 })
  return path
}

export async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

export async function readText(path, fallback = '') {
  try {
    return await readFile(path, 'utf8')
  } catch {
    return fallback
  }
}

export async function readJson(path, fallback = undefined) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return fallback
  }
}

export async function writeFileAtomic(path, content, mode = 0o600) {
  await ensureDir(dirname(path))
  const tmp = `${path}.tmp-${process.pid}-${randomUUID().slice(0, 6)}`
  await writeFile(tmp, content, { encoding: 'utf8', mode })
  await rename(tmp, path)
  try {
    await chmod(path, mode)
  } catch {
    // Windows or a filesystem without POSIX modes.
  }
  return path
}

export async function writeJson(path, value, mode = 0o600) {
  return writeFileAtomic(path, `${JSON.stringify(value, null, 2)}\n`, mode)
}

export async function listFiles(dir, suffix = '') {
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    return entries
      .filter(entry => entry.isFile() && entry.name.endsWith(suffix))
      .map(entry => join(dir, entry.name))
      .sort()
  } catch {
    return []
  }
}

export function stripBom(text) {
  return String(text || '').replace(/^\uFEFF/, '')
}

export function normalizeNewlines(text) {
  return stripBom(text).replace(/\r\n?/g, '\n')
}

export function oneLine(text) {
  return String(text || '').replace(/[\r\n]+/g, ' ').trim()
}

export function safeRelative(path) {
  return path.split(sep).join('/')
}

export async function removeFile(path) {
  await rm(path, { force: true })
}

export function parseFrontmatter(text) {
  const source = normalizeNewlines(text)
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(source)
  if (!match) return { data: {}, body: source }
  const data = {}
  for (const line of match[1].split('\n')) {
    const index = line.indexOf(':')
    if (index < 0) continue
    const key = line.slice(0, index).trim()
    let value = line.slice(index + 1).trim()
    if (!key) continue
    if (value === 'null') value = null
    else if (value === 'true') value = true
    else if (value === 'false') value = false
    else if (/^-?\d+(\.\d+)?$/.test(value)) value = Number(value)
    else if (value.startsWith('"') && value.endsWith('"')) {
      try { value = JSON.parse(value) } catch { value = value.slice(1, -1) }
    } else if (value.startsWith('[') || value.startsWith('{')) {
      try { value = JSON.parse(value) } catch { /* keep string */ }
    }
    data[key] = value
  }
  return { data, body: match[2] }
}

export function stringifyFrontmatter(data, body) {
  const lines = ['---']
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue
    if (value === null) lines.push(`${key}: null`)
    else if (typeof value === 'number' || typeof value === 'boolean') lines.push(`${key}: ${value}`)
    else if (Array.isArray(value) || (typeof value === 'object')) lines.push(`${key}: ${JSON.stringify(value)}`)
    else lines.push(`${key}: ${JSON.stringify(String(value))}`)
  }
  lines.push('---', '')
  return `${lines.join('\n')}${body || ''}`
}

export function resolveUserPath(input) {
  if (!input) return ''
  return resolve(input.replace(/^~(?=$|[/\\])/, homedir()))
}
