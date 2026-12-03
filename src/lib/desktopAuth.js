const DESKTOP_CALLBACK_URL = 'markitdown://auth/callback'
const DESKTOP_TOKEN_KEY = 'markitdown.desktop.session-token'
const DESKTOP_HANDOFF_STATE_KEY = 'markitdown.web.desktop-handoff'

export function isElectronApp() {
  return Boolean(window.markitdown?.isElectron)
}

export function getApiBaseUrl() {
  if (isElectronApp()) {
    return (import.meta.env.VITE_API_BASE_URL || 'https://markitdown.neosparkx.com').replace(/\/$/, '')
  }
  return ''
}

export function getDesktopToken() {
  try {
    return localStorage.getItem(DESKTOP_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setDesktopToken(token) {
  try {
    if (token) localStorage.setItem(DESKTOP_TOKEN_KEY, token)
    else localStorage.removeItem(DESKTOP_TOKEN_KEY)
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDesktopToken() {
  setDesktopToken('')
}

export function rememberDesktopHandoffFromUrl() {
  if (isElectronApp()) return null
  const params = new URLSearchParams(window.location.search)
  if (params.get('desktop') === '1') {
    const state = params.get('state') || ''
    if (state) {
      try {
        sessionStorage.setItem(
          DESKTOP_HANDOFF_STATE_KEY,
          JSON.stringify({ desktop: true, state, savedAt: Date.now() })
        )
      } catch {
        // Ignore sessionStorage errors
      }
      return { desktop: true, state }
    }
  }
  return null
}

export function getDesktopHandoffContext() {
  if (isElectronApp()) return null
  const params = new URLSearchParams(window.location.search)
  if (params.get('desktop') === '1') {
    const state = params.get('state') || ''
    if (state) return { desktop: true, state }
  }
  try {
    const raw = sessionStorage.getItem(DESKTOP_HANDOFF_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.desktop && parsed?.state && Date.now() - parsed.savedAt < 10 * 60 * 1000) {
      return { desktop: true, state: parsed.state }
    }
    sessionStorage.removeItem(DESKTOP_HANDOFF_STATE_KEY)
  } catch {
    // Ignore malformed sessionStorage
  }
  return null
}

export function clearDesktopHandoffContext() {
  try {
    sessionStorage.removeItem(DESKTOP_HANDOFF_STATE_KEY)
  } catch {
    // Ignore
  }
}

export function isDesktopHandoff() {
  return Boolean(getDesktopHandoffContext())
}

export function getDesktopState() {
  return getDesktopHandoffContext()?.state || ''
}

export function getAuthCallbackUrl() {
  const ctx = getDesktopHandoffContext()
  const callback = new URL('/auth/callback', window.location.origin)
  if (ctx?.desktop && ctx?.state) {
    callback.searchParams.set('desktop', '1')
    callback.searchParams.set('state', ctx.state)
  }
  return callback.toString()
}

export function buildDesktopTokenCallbackUrl(token, state) {
  if (!state || !token) return ''
  const params = new URLSearchParams({
    token,
    type: 'desktop',
  })
  return `${DESKTOP_CALLBACK_URL}?state=${encodeURIComponent(state)}#${params.toString()}`
}

export function closeDesktopHandoffWindow(delayMs = 800) {
  return setTimeout(() => {
    window.open('', '_self')
    window.close()
  }, delayMs)
}

export function redirectDesktopToken(token, options = {}) {
  const { closeWindow = true, closeDelayMs = 800 } = options
  const state = getDesktopState()
  const callbackUrl = buildDesktopTokenCallbackUrl(token, state)
  if (!callbackUrl) return ''
  clearDesktopHandoffContext()
  window.location.href = callbackUrl
  if (closeWindow) closeDesktopHandoffWindow(closeDelayMs)
  return callbackUrl
}
