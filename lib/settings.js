import { exists, legacySettingsFile, readJson, settingsFile, writeJson } from './paths.js'

const SECRET_KEY = 'DREAMTRACE_ZHIHU_ACCESS_SECRET'
const LEGACY_SECRET_KEY = 'ECHO_ZHIHU_ACCESS_SECRET'
let settingsMigrated = false

const DEFAULT_SETTINGS = {
  utilityProvider: '',
  utilityModel: '',
  autoCapture: true,
  autoDream: true,
  websiteUrl: '',
  websiteToken: '',
  zhihuId: '',
  dreamIntervalHours: 24,
  dreamMinSessions: 5,
  snapshotTokenBudget: 800,
}

export function getService(ctx, name) {
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

async function ensureSettingsMigrated() {
  if (settingsMigrated) return
  settingsMigrated = true
  try {
    if (await exists(settingsFile())) return
    if (!(await exists(legacySettingsFile()))) return
    const value = await readJson(legacySettingsFile(), {})
    await writeJson(settingsFile(), value)
  } catch {
    // The caller still gets defaults; a failed migration must not block the panel.
  }
}

export async function getSettings() {
  await ensureSettingsMigrated()
  const value = await readJson(settingsFile(), {})
  return { ...DEFAULT_SETTINGS, ...(value && typeof value === 'object' ? value : {}) }
}

export async function saveSettings(patch) {
  const current = await getSettings()
  const next = { ...current, ...(patch || {}) }
  await writeJson(settingsFile(), next)
  return next
}

export function publicSettings(settings) {
  const { websiteToken, zhihuSecret, ...rest } = settings
  return { ...rest, websiteTokenConfigured: Boolean(websiteToken), zhihuSecretConfigured: Boolean(zhihuSecret) }
}

export async function getZhihuSecret(ctx) {
  const credentials = getService(ctx, 'credentials')
  if (credentials?.resolve) {
    for (const key of [SECRET_KEY, LEGACY_SECRET_KEY]) {
      try {
        const hit = await credentials.resolve(key)
        if (hit?.value) return hit.value
      } catch {
        // try the next key, then the plugin-local fallback
      }
    }
  }
  const settings = await getSettings()
  return typeof settings.zhihuSecret === 'string' ? settings.zhihuSecret : ''
}

export async function setZhihuSecret(ctx, value) {
  const secret = String(value || '').trim()
  const credentials = getService(ctx, 'credentials')
  if (credentials?.set) {
    try {
      if (!secret) {
        if (credentials.unset) {
          for (const key of [SECRET_KEY, LEGACY_SECRET_KEY]) await credentials.unset(key)
        }
      } else {
        await credentials.set(SECRET_KEY, secret)
        if (credentials.unset) {
          try { await credentials.unset(LEGACY_SECRET_KEY) } catch { /* old key may not exist */ }
        }
      }
      const settings = await getSettings()
      if (settings.zhihuSecret) {
        delete settings.zhihuSecret
        await writeJson(settingsFile(), settings)
      }
      return { configured: Boolean(secret), storage: 'credentials' }
    } catch {
      // fall back to the owner-only local settings file
    }
  }
  const settings = await getSettings()
  if (secret) settings.zhihuSecret = secret
  else delete settings.zhihuSecret
  await writeJson(settingsFile(), settings)
  return { configured: Boolean(secret), storage: 'local' }
}

export async function zhihuSecretStatus(ctx) {
  const credentials = getService(ctx, 'credentials')
  if (credentials?.describe) {
    for (const key of [SECRET_KEY, LEGACY_SECRET_KEY]) {
      try {
        const info = await credentials.describe(key)
        if (info?.configured) return { configured: true, storage: 'credentials' }
      } catch {
        // try the next key, then the plugin-local fallback
      }
    }
  }
  const settings = await getSettings()
  return { configured: Boolean(settings.zhihuSecret), storage: settings.zhihuSecret ? 'local' : 'none' }
}

export async function resolveUtilityRoute(ctx) {
  const settings = await getSettings()
  if (settings.utilityProvider && settings.utilityModel) {
    return { provider: settings.utilityProvider, model: settings.utilityModel }
  }
  const defaults = getService(ctx, 'agentDefaultModel')
  if (defaults?.currentSelection) {
    try {
      const selection = defaults.currentSelection()
      if (selection?.provider && selection?.model) return selection
    } catch {
      // fall through
    }
  }
  const llm = getService(ctx, 'llm')
  if (llm?.listProviders && llm?.listModels) {
    let providers = []
    try {
      providers = await llm.listProviders()
    } catch {
      providers = []
    }
    for (const provider of providers || []) {
      const id = provider?.id || provider?.provider || provider?.name
      if (!id) continue
      let models = []
      try {
        models = await llm.listModels(id)
      } catch {
        models = []
      }
      const model = (models || []).find(item => item?.id)?.id
      if (model) return { provider: id, model }
    }
  }
  return undefined
}

export async function listModelChoices(ctx) {
  const llm = getService(ctx, 'llm')
  if (!llm?.listProviders || !llm?.listModels) return []
  let providers = []
  try {
    providers = await llm.listProviders()
  } catch {
    providers = []
  }
  const out = []
  for (const provider of providers || []) {
    const id = provider?.id || provider?.provider || provider?.name
    if (!id) continue
    let models = []
    try {
      models = await llm.listModels(id)
    } catch {
      models = []
    }
    for (const model of models || []) {
      if (model?.id) out.push({ provider: id, model: model.id, label: model.label || model.name || model.id })
    }
  }
  return out
}
