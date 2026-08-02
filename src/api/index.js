import { request, normalizeList, API_BASE } from './request'

// ===== System =====
export const healthCheck = () => request('/api/system/health')

// ===== Conversations 会话 =====
export const getConversations = () =>
  request('/api/conversations').then(normalizeList)

export const getConversation = (id) => request(`/api/conversations/${id}`)

export const createConversation = (data = {}) =>
  request('/api/conversations', {
    method: 'POST',
    body: JSON.stringify({ title: '新对话', document_ids: [], ...data }),
  })

export const updateConversation = (id, data) =>
  request(`/api/conversations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })

export const deleteConversation = (id) =>
  request(`/api/conversations/${id}`, { method: 'DELETE' })

export const getMessages = (id) =>
  request(`/api/conversations/${id}/messages`).then(normalizeList)

// ===== Documents 文档 =====
export const getDocuments = () => request('/api/documents').then(normalizeList)

export const getDocument = (id) => request(`/api/documents/${id}`)

export const deleteDocument = (id) =>
  request(`/api/documents/${id}`, { method: 'DELETE' })

export const uploadDocument = (file) => {
  // 返回 { code, msg, data: { document_id, status } }
  const form = new FormData()
  form.append('file', file)
  return request('/api/documents/upload', { method: 'POST', body: form })
}

// ===== Knowledge 知识库 =====
export const getKnowledgeStats = () => request('/api/knowledge/stats')

export const knowledgeSearch = (query, topK = null) =>
  request('/api/knowledge/search', {
    method: 'POST',
    body: JSON.stringify({ query, top_k: topK }),
  }).then(normalizeList)

// ===== Chat 聊天 =====
export const chat = (body) =>
  request('/api/chat', { method: 'POST', body: JSON.stringify(body) })

export const chatSuggestions = (body) =>
  request('/api/chat/suggestions', { method: 'POST', body: JSON.stringify(body) })

/**
 * 聊天流式接口（SSE）
 * @param {Object} body { conversation_id, message, temperature? }
 * @param {Object} callbacks { onChunk(content), onDone(evt), onError(msg) }
 */
export async function chatStream(body, callbacks = {}) {
  const { onChunk, onDone, onError } = callbacks
  try {
    const res = await fetch(`${API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(text || `聊天请求失败 (${res.status})`)
    }

    // 非流式响应（如会话不存在的错误 JSON）
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('text/event-stream')) {
      const text = await res.text()
      let data = null
      try {
        data = JSON.parse(text)
      } catch {
        /* ignore */
      }
      const msg = (data && data.msg) || '聊天请求失败'
      if (onError) {
        onError(msg)
        return
      }
      throw new Error(msg)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      // SSE 事件以空行分隔
      let idx
      while ((idx = buffer.indexOf('\n\n')) !== -1) {
        const raw = buffer.slice(0, idx)
        buffer = buffer.slice(idx + 2)

        // 提取 data: 后的内容
        const dataLine = raw
          .split('\n')
          .map((s) => s.trim())
          .filter((s) => s.startsWith('data:'))
          .map((s) => s.slice(5).trim())
          .join('')
        if (!dataLine) continue

        let evt
        try {
          evt = JSON.parse(dataLine)
        } catch {
          continue
        }

        if (evt.type === 'chunk') {
          if (onChunk) onChunk(evt.content || '')
        } else if (evt.type === 'done') {
          if (onDone) onDone(evt)
        } else if (evt.type === 'error') {
          if (onError) onError(evt.msg || '生成回复失败')
        }
      }
    }
  } catch (e) {
    if (onError) onError(e.message)
    else throw e
  }
}
