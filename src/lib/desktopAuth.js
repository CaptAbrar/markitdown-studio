const DESKTOP_CALLBACK_URL = 'markitdown://auth/callback'

export function isElectronApp() {
  return Boolean(window.markitdown?.isElectron)
}

export function isDesktopHandoff() {
  return !isElectronApp() && new URLSearchParams(window.location.search).get('desktop') === '1'
}

export function getDesktopState() {
  return new URLSearchParams(window.location.search).get('state') || ''
}

export function getAuthRedirectUrl() {
  if (isElectronApp()) return DESKTOP_CALLBACK_URL

  if (isDesktopHandoff()) {
    const state = getDesktopState()
    const callback = new URL('/auth/callback', window.location.origin)
    callback.searchParams.set('desktop', '1')
    if (state) callback.searchParams.set('state', state)
    return callback.toString()
  }

  return `${window.location.origin}/auth/callback`
}

export function getDesktopSessionCallbackUrl(session) {
  const state = getDesktopState()
  if (!isDesktopHandoff() || !state || !session?.access_token || !session?.refresh_token) return ''

  const params = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: String(session.expires_in || 3600),
    token_type: session.token_type || 'bearer',
    type: 'desktop',
  })

  return `${DESKTOP_CALLBACK_URL}?state=${encodeURIComponent(state)}#${params.toString()}`
}

export function closeDesktopHandoffWindow() {
  setTimeout(() => {
    window.open('', '_self')
    window.close()
  }, 800)
}

export function redirectDesktopSession(session, options = {}) {
  const { closeWindow = true } = options
  const callbackUrl = getDesktopSessionCallbackUrl(session)
  if (!callbackUrl) return false
  window.location.href = callbackUrl
  if (closeWindow) closeDesktopHandoffWindow()
  return true
}
