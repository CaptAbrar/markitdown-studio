import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../context/LanguageContext'
import LanguageSwitcher from './LanguageSwitcher'
import ConverterPage from '../pages/ConverterPage'
import HistoryPage from '../pages/HistoryPage'
import ProfilePage from '../pages/ProfilePage'

const LOGIN_URL = 'https://markitdown.neosparkx.com/login'
const AUTH_STATE_KEY = 'markitdown.desktop.auth-state'
const AUTH_STATE_TTL_MS = 10 * 60 * 1000

function createState() {
  const state = crypto.randomUUID()
  sessionStorage.setItem(AUTH_STATE_KEY, JSON.stringify({ state, createdAt: Date.now() }))
  return state
}

function readCallback(url) {
  const callback = new URL(url)
  if (callback.protocol !== 'markitdown:' || callback.hostname !== 'auth' || callback.pathname !== '/callback') {
    throw new Error('Rejected callback origin')
  }

  const stored = JSON.parse(sessionStorage.getItem(AUTH_STATE_KEY) || 'null')
  const state = callback.searchParams.get('state')
  if (!stored || !state || stored.state !== state || Date.now() - stored.createdAt > AUTH_STATE_TTL_MS) {
    throw new Error('This sign-in attempt is expired or was not started by this app')
  }

  const params = new URLSearchParams(callback.hash.replace(/^#/, ''))
  const errorDescription = params.get('error_description') || params.get('error')
  if (errorDescription) throw new Error(errorDescription)

  const token = params.get('token')
  if (!token) throw new Error('The browser did not return a valid session token')
  return { token }
}

function DesktopCopyright({ inverted = false }) {
  return (
    <div className={`text-label-caps ${inverted ? 'text-[#F4F4F0]' : 'text-primary'} tracking-[0.14em]`}>
      © 2026 NEOSPARKX. ALL RIGHTS RESERVED.
    </div>
  )
}

function DesktopLogin() {
  const { completeDesktopSignIn, signOut } = useAuth()
  const { t } = useLanguage()
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [activeLoginUrl, setActiveLoginUrl] = useState('')
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [showManualFallback, setShowManualFallback] = useState(false)
  const [manualCallbackUrl, setManualCallbackUrl] = useState('')

  const processCallbackUrl = async (callbackUrl) => {
    setStatus('checking')
    setError('')
    try {
      const { token } = readCallback(callbackUrl.trim())
      await completeDesktopSignIn(token)
      sessionStorage.removeItem(AUTH_STATE_KEY)
      setStatus('success')
    } catch (callbackError) {
      setStatus('waiting')
      setError(callbackError.message || 'Sign-in could not be verified')
    }
  }

  useEffect(() => {
    const removeListener = window.markitdown.onAuthCallback(async (callbackUrl) => {
      setStatus('checking')
      setError('')
      try {
        const { token } = readCallback(callbackUrl)
        await completeDesktopSignIn(token)
        sessionStorage.removeItem(AUTH_STATE_KEY)
        setStatus('success')
      } catch (callbackError) {
        sessionStorage.removeItem(AUTH_STATE_KEY)
        await signOut().catch(() => {})
        setStatus('error')
        setError(callbackError.message || 'Sign-in could not be verified')
      }
    })
    return removeListener
  }, [completeDesktopSignIn, signOut])

  const startLogin = async () => {
    try {
      setError('')
      setCopiedUrl(false)
      const state = createState()
      const loginUrl = `${LOGIN_URL}?desktop=1&state=${encodeURIComponent(state)}`
      setActiveLoginUrl(loginUrl)
      setStatus('waiting')
      await window.markitdown.openExternal(loginUrl)
    } catch (startError) {
      sessionStorage.removeItem(AUTH_STATE_KEY)
      setStatus('error')
      setError(startError.message || 'Could not open the browser login page')
    }
  }

  const copyLoginUrl = async () => {
    if (!activeLoginUrl) return
    try {
      await navigator.clipboard.writeText(activeLoginUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2500)
    } catch {
      setError('Could not access clipboard. You can still click Continue in Browser.')
    }
  }

  const submitManualCallback = async (e) => {
    e.preventDefault()
    if (!manualCallbackUrl.trim()) return
    await processCallbackUrl(manualCallbackUrl)
  }

  return (
    <main className="min-h-screen bg-[#101010] text-[#F4F4F0] flex items-stretch">
      <section className="hidden lg:flex lg:w-[46%] p-xxl flex-col justify-between border-r border-[#454545]">
        <div>
          <div className="text-label-caps text-[#9B9B94] mb-xl">MARKITDOWN / DESKTOP</div>
          <h1 className="text-[clamp(42px,5vw,78px)] leading-[0.92] tracking-[-0.06em] font-bold max-w-lg">
            MARKITDOWN NOW ON
            <br />
            YOUR MACHINE .
          </h1>
        </div>
        <div className="space-y-lg">
          <p className="text-body-md text-[#B9B9B2] max-w-sm">
            A focused workspace for turning files into clean Markdown with the Microsoft MarkItDown engine.
          </p>
          <DesktopCopyright inverted />
        </div>
      </section>
      <section className="relative flex-1 bg-[#F4F4F0] text-primary flex items-center justify-center p-lg md:p-xxl">
        <div className="absolute top-md right-md">
          <LanguageSwitcher compact />
        </div>
        <div className="w-full max-w-[430px]">
          <div className="text-label-caps text-secondary mb-md">{t('desktop.workspace')}</div>
          <h2 className="text-display-lg-mobile md:text-display-lg mb-md">{t('desktop.signInHeading')}</h2>
          <div className="border-t border-primary pt-lg">
            <p className="text-body-md text-secondary mb-lg">
              {t('desktop.signInDesc')}
            </p>
            {error && (
              <div className="border-2 border-primary bg-primary text-on-primary p-md mb-lg text-body-md">
                {error}
              </div>
            )}
            {status === 'checking' ? (
              <div className="border border-primary p-md text-label-caps animate-pulse">VERIFYING SESSION...</div>
            ) : status === 'success' ? (
              <div className="border border-primary p-md text-label-caps">
                LOGIN CONFIRMED. OPENING WORKSPACE...
              </div>
            ) : (
              <div className="space-y-sm">
                <button
                  onClick={startLogin}
                  className="w-full bg-primary text-on-primary border-2 border-primary px-lg py-md text-label-caps hover:bg-transparent hover:text-primary transition-colors cursor-pointer"
                >
                  {status === 'waiting' ? t('desktop.reopenBrowser') : t('desktop.continueBrowser')}
                </button>
                {status === 'waiting' && activeLoginUrl && (
                  <div className="border border-primary bg-white p-md space-y-sm">
                    <p className="text-xs font-mono text-secondary">
                      Wrong browser profile or Windows blocked the redirect? Copy the login link into your preferred browser, then paste the handoff link back here.
                    </p>
                    <div className="flex flex-wrap gap-xs">
                      <button
                        type="button"
                        onClick={copyLoginUrl}
                        className="border border-primary bg-[#F4F4F0] text-primary px-sm py-xs text-[11px] font-mono font-bold hover:bg-primary hover:text-white transition-colors cursor-pointer"
                      >
                        {copiedUrl ? t('desktop.copiedLoginUrl') : t('desktop.copyLoginUrl')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowManualFallback((prev) => !prev)}
                        className="border border-primary bg-white text-primary px-sm py-xs text-[11px] font-mono font-bold hover:bg-primary hover:text-white transition-colors cursor-pointer"
                      >
                        {showManualFallback ? t('desktop.hideCallback') : t('desktop.pasteCallback')}
                      </button>
                    </div>
                    {showManualFallback && (
                      <form onSubmit={submitManualCallback} className="space-y-xs pt-xs border-t border-outline-variant">
                        <label htmlFor="desktop-manual-callback" className="text-[10px] font-mono font-bold text-secondary block">
                          PASTE MARKITDOWN:// CALLBACK URL
                        </label>
                        <input
                          id="desktop-manual-callback"
                          type="text"
                          value={manualCallbackUrl}
                          onChange={(e) => setManualCallbackUrl(e.target.value)}
                          placeholder="markitdown://auth/callback?state=...#token=..."
                          className="w-full border border-primary bg-[#F4F4F0] px-sm py-xs text-xs font-mono text-primary focus:outline-none focus:bg-white"
                        />
                        <button
                          type="submit"
                          className="w-full bg-primary text-on-primary border border-primary py-xs text-[11px] font-mono font-bold hover:bg-[#FF6B00] hover:text-black transition-colors cursor-pointer"
                        >
                          {t('desktop.completeManual')}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
            <p className="text-code-sm text-secondary mt-lg">
              SECURE HANDOFF · STATE VALIDATED · SESSION SECURITY VERIFIED.
            </p>
          </div>
        </div>
        <div className="absolute bottom-lg left-lg md:bottom-xxl md:left-xxl lg:hidden">
          <DesktopCopyright />
        </div>
      </section>
    </main>
  )
}

function DesktopShell({ children }) {
  const { user, signOut } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const title = useMemo(
    () =>
      location.pathname === '/history'
        ? t('history.title')
        : location.pathname === '/profile'
          ? t('desktop.account')
          : t('nav.converter'),
    [location.pathname, t]
  )
  const logout = async () => {
    await signOut()
    navigate('/')
  }
  const navLinkClass = ({ isActive }) =>
    `px-sm py-sm text-label-caps transition-colors ${isActive ? 'bg-[#F4F4F0] text-primary' : 'text-[#B9B9B2] hover:text-white'}`
  const mobileNavLinkClass = ({ isActive }) =>
    `px-sm py-xs text-label-caps border border-primary transition-colors ${isActive ? 'bg-primary text-on-primary' : 'text-primary bg-transparent'}`

  return (
    <div className="h-screen overflow-hidden bg-[#E9E9E3] text-primary flex">
      <aside className="hidden md:flex h-screen w-[264px] shrink-0 bg-[#101010] text-[#F4F4F0] p-md flex-col overflow-y-auto custom-scrollbar">
        <div className="px-sm pt-sm pb-xl border-b border-[#3B3B3B]">
          <div className="text-headline-md tracking-[0.12em] font-bold">MARKITDOWN</div>
          <div className="text-code-sm text-[#9B9B94] mt-xs">DESKTOP / LOCAL ENGINE</div>
          <p className="text-code-sm text-[#B9B9B2] mt-md leading-relaxed">
            Use this companion app when the web app cannot cover every Microsoft MarkItDown format. Files convert on your Windows machine; history still syncs to your account.
          </p>
        </div>
        <nav className="py-lg flex flex-col gap-xs">
          <NavLink to="/" end className={navLinkClass}>
            {t('converter.startNew')}
          </NavLink>
          <NavLink to="/history" className={navLinkClass}>
            {t('nav.history')}
          </NavLink>
          <NavLink to="/profile" className={navLinkClass}>
            {t('desktop.account')}
          </NavLink>
        </nav>
        <div className="mt-auto border-t border-[#3B3B3B] pt-md">
          <div className="text-code-sm text-[#B9B9B2] truncate mb-sm" title={user.email}>
            {user.user_metadata?.username || user.email}
          </div>
          <button
            onClick={logout}
            className="w-full border border-[#777] px-sm py-sm text-label-caps text-left hover:bg-[#F4F4F0] hover:text-primary"
          >
            {t('nav.logout')}
          </button>
        </div>
      </aside>
      <div className="flex-1 min-w-0 h-screen overflow-hidden flex flex-col">
        <header className="shrink-0 bg-[#F4F4F0] border-b border-primary px-md md:px-lg py-md">
          <div className="flex items-start md:items-center justify-between gap-md">
            <div className="min-w-0">
              <div className="text-label-caps text-secondary truncate">WORKSPACE / {title}</div>
              <nav className="md:hidden flex flex-wrap gap-xs mt-sm">
                <NavLink to="/" end className={mobileNavLinkClass}>
                  {t('nav.converter')}
                </NavLink>
                <NavLink to="/history" className={mobileNavLinkClass}>
                  {t('nav.history')}
                </NavLink>
                <NavLink to="/profile" className={mobileNavLinkClass}>
                  {t('desktop.account')}
                </NavLink>
              </nav>
            </div>
            <div className="flex items-center gap-sm shrink-0">
              <LanguageSwitcher compact />
              <div className="hidden sm:block text-code-sm text-secondary text-right">LOCAL ENGINE</div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto custom-scrollbar">{children}</main>
        <footer className="shrink-0 border-t border-primary bg-[#F4F4F0] px-md md:px-lg py-lg">
          <DesktopCopyright />
        </footer>
      </div>
    </div>
  )
}

export default function DesktopApp() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <main className="min-h-screen bg-[#101010] text-[#F4F4F0] flex items-center justify-center text-label-caps animate-pulse">
        CHECKING SESSION...
      </main>
    )
  }
  if (!user) return <DesktopLogin />
  return (
    <DesktopShell>
      <Routes>
        <Route path="/" element={<ConverterPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<ConverterPage />} />
      </Routes>
    </DesktopShell>
  )
}
