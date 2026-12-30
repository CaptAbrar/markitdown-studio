import { getApiBaseUrl, getDesktopToken, isElectronApp } from './desktopAuth'

let tokenProvider = null
const contentCache = new Map() // key/id -> markdown string

export function isBackendConfigured() {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim()
  const clerkKey = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim()
  return Boolean(apiBase || clerkKey || isElectronApp())
}

export function setAuthTokenProvider(fn) {
  tokenProvider = typeof fn === 'function' ? fn : null
}

export function clearConversionContentCache() {
  contentCache.clear()
}

async function resolveAuthToken() {
  if (tokenProvider) {
    const token = await tokenProvider()
    if (token) return token
  }
  if (isElectronApp()) {
    return getDesktopToken() || null
  }
  return null
}

async function apiFetch(path, options = {}) {
  const { headers = {}, skipAuth = false, ...rest } = options
  const mergedHeaders = new Headers(headers)

  if (!skipAuth && !mergedHeaders.has('Authorization')) {
    const token = await resolveAuthToken()
    if (!token) {
      throw new Error('Authentication required')
    }
    mergedHeaders.set('Authorization', `Bearer ${token}`)
  }

  const baseUrl = getApiBaseUrl()
  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: mergedHeaders,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const errJson = await response.json()
      if (errJson?.error) message = errJson.error
    } catch {
      // Non-JSON error body
    }
    const err = new Error(message)
    err.status = response.status
    const retryAfter = response.headers.get('Retry-After')
    if (retryAfter) {
      const parsedRetry = Number.parseInt(retryAfter, 10)
      if (Number.isFinite(parsedRetry) && parsedRetry > 0) {
        err.retryAfterSeconds = parsedRetry
      }
    }
    throw err
  }

  return response
}

export async function saveConversion(conversionResult) {
  const headers = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'X-File-Name': encodeURIComponent(conversionResult.fileName || 'untitled.md'),
    'X-File-Size': String(conversionResult.fileSize || 0),
    'X-File-Type': encodeURIComponent(conversionResult.fileType || 'MD'),
    'X-Status': 'success',
  }
  if (conversionResult.pageCount != null) {
    headers['X-Page-Count'] = String(conversionResult.pageCount)
  }
  if (conversionResult.processingTimeMs != null) {
    headers['X-Processing-Time-Ms'] = String(conversionResult.processingTimeMs)
  }

  const res = await apiFetch('/api/conversions', {
    method: 'POST',
    headers,
    body: conversionResult.markdown || '',
  })
  const saved = await res.json()
  if (saved?.id) {
    contentCache.set(saved.key || saved.id, conversionResult.markdown || '')
  }
  return saved
}

export async function fetchConversions(page = 1, limit = 10) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  const res = await apiFetch(`/api/conversions?${params.toString()}`)
  return res.json()
}

export async function fetchConversionContent(id, key) {
  const cacheKey = key || id
  if (contentCache.has(cacheKey)) {
    return contentCache.get(cacheKey)
  }

  const query = key ? `?key=${encodeURIComponent(key)}` : ''
  const res = await apiFetch(`/api/conversions/${encodeURIComponent(id)}/content${query}`)
  const text = await res.text()
  contentCache.set(cacheKey, text)
  return text
}

export async function deleteConversion(id, key) {
  const query = key ? `?key=${encodeURIComponent(key)}` : ''
  const res = await apiFetch(`/api/conversions/${encodeURIComponent(id)}${query}`, {
    method: 'DELETE',
  })
  contentCache.delete(key || id)
  contentCache.delete(id)
  return res.json()
}

export async function fetchConversionStats() {
  const res = await apiFetch('/api/conversions/stats')
  return res.json()
}

export async function mintDesktopSession(clerkToken) {
  const res = await apiFetch('/api/desktop-session', {
    method: 'POST',
    headers: clerkToken ? { Authorization: `Bearer ${clerkToken}` } : {},
  })
  return res.json()
}

export async function verifyDesktopSessionToken(token) {
  const res = await apiFetch('/api/auth/me', {
    method: 'GET',
    skipAuth: true,
    headers: { Authorization: `Bearer ${token}` },
  })
  return res.json()
}

export async function submitReview({ name, email, rating, message, website, elapsedMs }) {
  const res = await apiFetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      email,
      rating,
      message,
      website,
      elapsedMs,
    }),
  })
  return res.json()
}

export async function fetchSeoIndex() {
  if (!isBackendConfigured()) {
    return { pages: [] }
  }
  const res = await apiFetch('/api/seo/index', { skipAuth: true })
  return res.json()
}

export async function fetchSeoPage(category, slug) {
  if (!isBackendConfigured()) {
    return null
  }
  const res = await apiFetch(
    `/api/seo/page/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`,
    { skipAuth: true }
  )
  return res.json()
}

export function trackSeoFunnelEvent(event, path) {
  if (!isBackendConfigured()) return
  try {
    const baseUrl = getApiBaseUrl()
    const payload = JSON.stringify({
      event,
      path: path || (typeof window !== 'undefined' ? window.location.pathname : '/'),
    })
    fetch(`${baseUrl}/api/seo/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Non-blocking telemetry
  }
}
