// HTTP 请求封装
// 后端地址默认 http://127.0.0.1:8000，可用 VITE_API_BASE 覆盖
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'

/**
 * 规范化列表响应：后端可能返回 null / [] / 单对象，统一成数组
 */
export function normalizeList(data) {
  if (data == null) return []
  return Array.isArray(data) ? data : [data]
}

/**
 * 通用请求方法
 */
export async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`
  const opts = { headers: {}, ...options }

  // 非 FormData 且未指定 Content-Type 时默认 JSON
  if (opts.body && !(opts.body instanceof FormData) && !opts.headers['Content-Type']) {
    opts.headers['Content-Type'] = 'application/json; charset=utf-8'
  }

  const res = await fetch(url, opts)
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    const msg =
      (data && data.detail) || (data && data.msg) || res.statusText || `请求失败 (${res.status})`
    throw new Error(typeof msg === 'string' ? msg : `请求失败 (${res.status})`)
  }
  return data
}
