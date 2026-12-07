import { realpath } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import {
  ensureDir,
  exists,
  itemsDir,
  kbEvidenceDir,
  memoryDir,
  nowIso,
  projectDir,
  projectFile,
  projectsRoot,
  readJson,
  shortHash,
  stateDir,
  voiceDir,
  writeJson,
} from './paths.js'
import { getService } from './settings.js'

export async function canonicalPath(path) {
  if (!path) return undefined
  try {
    return await realpath(path)
  } catch {
    return undefined
  }
}

export function projectRecord(canonical, workspace) {
  return {
    schemaVersion: 1,
    id: `dreamtrace_${shortHash(canonical, 12)}`,
    rootPath: canonical,
    workspaceId: workspace?.id || null,
    title: workspace?.title || basename(canonical),
    knowledgeBase: null,
    persona: null,
    lastDreamAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
}

async function readProjectMeta(canonical) {
  const value = await readJson(projectFile(canonical), undefined)
  if (value && typeof value === 'object' && value.rootPath === canonical) return value
  return undefined
}

export async function ensureProject(ctx, canonical, workspace) {
  await ensureDir(projectDir(canonical))
  await ensureDir(memoryDir(canonical))
  await ensureDir(itemsDir(canonical))
  await ensureDir(voiceDir(canonical))
  await ensureDir(kbEvidenceDir(canonical))
  await ensureDir(stateDir(canonical))
  let meta = await readProjectMeta(canonical)
  if (!meta) {
    meta = projectRecord(canonical, workspace)
    await writeJson(projectFile(canonical), meta)
  } else {
    let changed = false
    if (typeof meta.id === 'string' && meta.id.startsWith('echo_')) {
      meta.id = `dreamtrace_${meta.id.slice(5)}`
      changed = true
    }
    if (workspace?.id && meta.workspaceId !== workspace.id) {
      meta.workspaceId = workspace.id
      changed = true
    }
    if (workspace?.title && meta.title !== workspace.title) {
      meta.title = workspace.title
      changed = true
    }
    if (changed) {
      meta.updatedAt = nowIso()
      await writeJson(projectFile(canonical), meta)
    }
  }
  return { canonical, dir: projectDir(canonical), meta }
}

export async function resolveProject(ctx, cwd) {
  const canonical = await canonicalPath(cwd)
  if (!canonical) return undefined
  const registry = getService(ctx, 'workspaceRegistry')
  if (registry?.resolveByPath) {
    let dir = canonical
    for (;;) {
      let workspace
      try {
        workspace = await registry.resolveByPath(dir)
      } catch {
        workspace = undefined
      }
      if (workspace?.path) return ensureProject(ctx, workspace.path, workspace)
      const parent = dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  }
  return ensureProject(ctx, canonical, undefined)
}

export async function projectForPath(ctx, path) {
  if (!path) return undefined
  const canonical = await canonicalPath(path)
  if (!canonical) return undefined
  const registry = getService(ctx, 'workspaceRegistry')
  if (registry?.resolveByPath) {
    try {
      const workspace = await registry.resolveByPath(canonical)
      if (workspace?.path) return ensureProject(ctx, workspace.path, workspace)
    } catch {
      // fall through to the exact path
    }
  }
  return ensureProject(ctx, canonical, undefined)
}

export async function projectForAgent(ctx, agent) {
  return resolveProject(ctx, agent?.session?.header?.cwd)
}

export async function updateProject(ctx, canonical, patch) {
  const project = await ensureProject(ctx, canonical)
  const next = { ...project.meta, ...(patch || {}), updatedAt: nowIso() }
  await writeJson(projectFile(canonical), next)
  return next
}

export async function bindKnowledgeBase(ctx, path, knowledgeBase) {
  const project = await projectForPath(ctx, path)
  if (!project) throw new Error('无法解析该工作区路径')
  const value = knowledgeBase
    ? {
        id: String(knowledgeBase.id || knowledgeBase.KnowledgeBaseID || ''),
        name: String(knowledgeBase.name || knowledgeBase.Name || ''),
      }
    : null
  await updateProject(ctx, project.canonical, { knowledgeBase: value })
  return value
}

export async function listWorkspaces(ctx) {
  const registry = getService(ctx, 'workspaceRegistry')
  let registered = []
  if (registry?.list) {
    try {
      registered = (await registry.list()) || []
    } catch {
      registered = []
    }
  }
  const byPath = new Map()
  for (const workspace of registered) {
    if (!workspace?.path) continue
    const canonical = await canonicalPath(workspace.path)
    if (!canonical) continue
    byPath.set(canonical, {
      id: workspace.id,
      title: workspace.title || basename(canonical),
      path: canonical,
      registered: true,
    })
  }
  let dirs = []
  try {
    const { readdir } = await import('node:fs/promises')
    dirs = await readdir(projectsRoot(), { withFileTypes: true })
  } catch {
    dirs = []
  }
  for (const entry of dirs) {
    if (!entry.isDirectory()) continue
    const file = join(projectsRoot(), entry.name, 'project.json')
    const meta = await readJson(file, undefined)
    if (!meta?.rootPath) continue
    if (!byPath.has(meta.rootPath)) {
      byPath.set(meta.rootPath, {
        id: meta.workspaceId || meta.id,
        title: meta.title || basename(meta.rootPath),
        path: meta.rootPath,
        registered: false,
        missing: !(await exists(meta.rootPath)),
      })
    }
  }
  return [...byPath.values()].sort((a, b) => String(a.title).localeCompare(String(b.title), 'zh-Hans-CN'))
}

export async function listProjectRecords() {
  const out = []
  let dirs = []
  try {
    const { readdir } = await import('node:fs/promises')
    dirs = await readdir(projectsRoot(), { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of dirs) {
    if (!entry.isDirectory()) continue
    const meta = await readJson(join(projectsRoot(), entry.name, 'project.json'), undefined)
    if (meta?.rootPath) out.push(meta)
  }
  return out
}
