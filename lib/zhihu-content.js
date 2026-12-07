import { ZhihuError } from './kb.js'

const BASE = 'https://developer.zhihu.com'

function pickItems(payload) {
  const data = payload?.Data ?? payload?.data ?? payload
  if (Array.isArray(data?.Items)) return data.Items
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(payload?.Items)) return payload.Items
  return []
}

async function request(secret, path, query = {}) {
  if (!secret) throw new ZhihuError('还没有配置知乎 Access Secret', 'NO_SECRET')
  const url = new URL(`${BASE}${path}`)
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  }
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${secret}`,
      'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(30000),
  })
  const text = await response.text()
  let payload
  try { payload = JSON.parse(text) } catch { payload = undefined }
  if (!response.ok) throw new ZhihuError(`知乎 HTTP ${response.status}`, `HTTP_${response.status}`, response.status)
  if (!payload || typeof payload !== 'object') throw new ZhihuError('知乎返回了无法解析的内容', 'BAD_RESPONSE', response.status)
  const code = Number(payload.Code ?? payload.code ?? 0)
  if (code !== 0) {
    throw new ZhihuError(String(payload.Message || payload.message || `知乎请求失败（${code}）`), `ZHIHU_${code}`, response.status)
  }
  return payload
}

function normalizeContent(item, fallbackType = 'content') {
  return {
    Title: String(item?.Title || item?.title || item?.QuestionTitle || ''),
    Summary: String(item?.Summary || item?.summary || item?.Excerpt || item?.excerpt || ''),
    Url: String(item?.Url || item?.url || ''),
    ContentType: String(item?.ContentType || item?.contentType || fallbackType),
    CreatedAt: Number(item?.CreatedAt || item?.createdAt || 0) || null,
    LikeCount: Number(item?.LikeCount || item?.likeCount || item?.VoteUpCount || 0) || 0,
  }
}

export async function listOwnContents(secret, { limit = 50, type = 'all' } = {}) {
  const payload = await request(secret, '/api/v1/user/contents', {
    ContentType: type,
    Limit: Math.max(1, Math.min(50, Number(limit) || 50)),
    SortField: 'ts',
    SortOrder: 'desc',
  })
  return pickItems(payload).map(item => normalizeContent(item)).filter(item => item.Title || item.Summary || item.Url)
}

export async function searchZhihu(secret, query, count = 10) {
  const payload = await request(secret, '/api/v1/content/zhihu_search', {
    Query: String(query || '').trim().slice(0, 200),
    Count: Math.max(1, Math.min(20, Number(count) || 10)),
  })
  return pickItems(payload).map(item => normalizeContent(item, 'search')).filter(item => item.Title || item.Summary || item.Url)
}

export async function hotList(secret, limit = 20) {
  const payload = await request(secret, '/api/v1/content/hot_list', {
    Limit: Math.max(1, Math.min(30, Number(limit) || 20)),
  })
  return pickItems(payload).map(item => normalizeContent(item, 'hot')).filter(item => item.Title || item.Summary || item.Url)
}

export async function buildDomainBrief(secret, query) {
  const text = String(query || '').trim()
  if (!text) throw new ZhihuError('请先告诉鲸鱼娘她最近想了解什么领域', 'EMPTY_QUERY')
  const [search, hot] = await Promise.all([
    searchZhihu(secret, text, 10).catch(() => []),
    hotList(secret, 20).catch(() => []),
  ])
  const items = [...search, ...hot]
  return {
    query: text,
    createdAt: new Date().toISOString(),
    items: items.slice(0, 30),
  }
}
