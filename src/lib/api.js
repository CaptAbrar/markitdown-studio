import { getApiBaseUrl, getDesktopToken, isElectronApp } from './desktopAuth'

let tokenProvider = null
const contentCache = new Map() // key/id -> markdown string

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
  const res = await apiFetch('/api/seo/index', { skipAuth: true })
  return res.json()
}

export async function fetchSeoPage(category, slug) {
  const res = await apiFetch(
    `/api/seo/page/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`,
    { skipAuth: true }
  )
  return res.json()
}

export function trackSeoFunnelEvent(event, path) {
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

const GROWTH_ADMIN_TOKEN_KEY = 'markitdown.growth.admin-token'

function notifyGrowthAdminAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('growth-admin-auth-change'))
  }
}

export function getGrowthAdminToken() {
  try {
    try {
      localStorage.removeItem(GROWTH_ADMIN_TOKEN_KEY)
    } catch {
      // Ignore legacy storage cleanup errors
    }
    return sessionStorage.getItem(GROWTH_ADMIN_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function hasGrowthAdminToken() {
  return Boolean(getGrowthAdminToken())
}

export function setGrowthAdminToken(token) {
  try {
    try {
      localStorage.removeItem(GROWTH_ADMIN_TOKEN_KEY)
    } catch {
      // Ignore legacy storage cleanup errors
    }
    if (token) sessionStorage.setItem(GROWTH_ADMIN_TOKEN_KEY, token)
    else sessionStorage.removeItem(GROWTH_ADMIN_TOKEN_KEY)
    notifyGrowthAdminAuthChange()
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGrowthAdminToken() {
  setGrowthAdminToken('')
}

export async function loginGrowthAdmin(email, password) {
  const res = await apiFetch('/api/growth/login', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (data?.token) {
    setGrowthAdminToken(data.token)
  }
  return data
}

async function growthApiFetch(path, options = {}) {
  const adminToken = getGrowthAdminToken()
  if (adminToken) {
    try {
      const mergedHeaders = new Headers(options.headers || {})
      mergedHeaders.set('Authorization', `Bearer ${adminToken}`)
      return await apiFetch(path, { ...options, skipAuth: true, headers: mergedHeaders })
    } catch (err) {
      if (err?.status === 401) {
        clearGrowthAdminToken()
      }
      throw err
    }
  }
  return apiFetch(path, options)
}

export async function fetchGrowthOverview() {
  const res = await growthApiFetch('/api/growth/overview')
  return res.json()
}

export async function fetchGrowthPageDetail(category, slug) {
  const res = await growthApiFetch(
    `/api/growth/pages/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`
  )
  return res.json()
}

export async function updateGrowthPage(category, slug, body) {
  const res = await growthApiFetch(
    `/api/growth/pages/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  )
  return res.json()
}

export async function fetchGrowthMeetingDetail(id) {
  const res = await growthApiFetch(`/api/growth/meetings/${encodeURIComponent(id)}`)
  return res.json()
}

export async function createGrowthDirective(text) {
  const res = await growthApiFetch('/api/growth/directives', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, source: 'web-admin' }),
  })
  return res.json()
}

export async function updateGrowthDirective(id, body) {
  const res = await growthApiFetch(`/api/growth/directives/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}

export async function updateGrowthCodeProposal(id, body) {
  const res = await growthApiFetch(`/api/growth/code-proposals/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}
