const BASE = 'https://developer.zhihu.com'

export class ZhihuError extends Error {
  constructor(message, code = 'ZHIHU_ERROR', status = 0) {
    super(message)
    this.name = 'ZhihuError'
    this.code = code
    this.status = status
  }
}

function explainCode(code, message) {
  switch (Number(code)) {
    case 10001: return '知乎参数错误或内容不可用'
    case 20001: return '知乎鉴权失败，请检查 Access Secret'
    case 30001: return '知乎调用频率或额度超限，请稍后再试'
    case 30002: return '知乎额度不足'
    case 30003: return '知乎风控拒绝了这次请求'
    case 40004: return '知识库不存在或无权访问'
    case 50002: return '知识库检索失败，请稍后重试'
    case 90001: return '知乎服务内部错误'
    default: return message || `知乎请求失败（${code}）`
  }
}

async function request(secret, path, { method = 'GET', query, body } = {}) {
  if (!secret) throw new ZhihuError('还没有配置知乎 Access Secret', 'NO_SECRET')
  const url = new URL(`${BASE}${path}`)
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
  }
  const headers = {
    Authorization: `Bearer ${secret}`,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    })
  } catch (error) {
    throw new ZhihuError(`连得知乎失败：${error?.message || error}`, 'NETWORK')
  }
  const text = await response.text()
  let payload
  try { payload = JSON.parse(text) } catch { payload = undefined }
  if (!response.ok) {
    throw new ZhihuError(`知乎 HTTP ${response.status}`, `HTTP_${response.status}`, response.status)
  }
  if (!payload || typeof payload !== 'object') {
    throw new ZhihuError('知乎返回了无法解析的内容', 'BAD_RESPONSE', response.status)
  }
  if (Number(payload.Code) !== 0) {
    throw new ZhihuError(explainCode(payload.Code, payload.Message), `ZHIHU_${payload.Code}`, response.status)
  }
  return payload.Data
}

export async function listKnowledgeBases(secret) {
  const data = await request(secret, '/api/v1/knowledge/bases', { query: { Scope: 'all' } })
  const items = Array.isArray(data?.Items) ? data.Items : []
  return items.map(item => ({
    id: String(item.KnowledgeBaseID || ''),
    name: String(item.Name || '未命名知识库'),
    description: String(item.Description || ''),
    relation: String(item.Relation || ''),
    visibility: String(item.Visibility || ''),
    contentCount: Number(item.ContentCount || 0),
    isDefault: Boolean(item.IsDefault),
  })).filter(item => item.id)
}

export async function searchKnowledge(secret, knowledgeBaseId, query, limit = 6) {
  const text = String(query || '').trim()
  if (!text) throw new ZhihuError('检索词不能为空', 'EMPTY_QUERY')
  const data = await request(secret, '/api/v1/knowledge/search', {
    method: 'POST',
    body: {
      Query: text,
      KnowledgeBaseIDs: [String(knowledgeBaseId)],
      Limit: Math.max(1, Math.min(10, Number(limit) || 6)),
    },
  })
  const items = Array.isArray(data?.Items) ? data.Items : []
  return items.map((item, index) => ({
    document: String(item.DocName || '未命名文档'),
    knowledgeBaseId: String(item.KnowledgeBaseID || knowledgeBaseId),
    content: Array.isArray(item.Content) ? item.Content.map(String) : [],
    originUrl: String(item.OriginUrl || ''),
    recallId: String(item.RecallContentID || ''),
    citationId: `kb-${index + 1}`,
  }))
}

export function formatKnowledgeResults(items) {
  if (!items.length) return '知识库里没有检索到相关内容。'
  return items.map((item, index) => {
    const lines = [`[${index + 1}] ${item.document}`]
    for (const chunk of item.content) lines.push(chunk)
    if (item.originUrl) lines.push(`来源：${item.originUrl}`)
    return lines.join('\n')
  }).join('\n\n')
}
