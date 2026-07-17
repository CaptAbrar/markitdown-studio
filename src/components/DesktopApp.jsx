import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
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

  const accessToken = params.get('access_token')
  const refreshToken = params.get('refresh_token')
  if (!accessToken || !refreshToken) throw new Error('The browser did not return a valid session')
  return { accessToken, refreshToken }
}

function DesktopLogin() {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    const removeListener = window.markitdown.onAuthCallback(async (callbackUrl) => {
      setStatus('checking')
      setError('')
      try {
        const { accessToken, refreshToken } = readCallback(callbackUrl)
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (sessionError) throw sessionError
        const { data, error: userError } = await supabase.auth.getUser()
        if (userError || !data.user) throw userError || new Error('The session could not be verified')
        sessionStorage.removeItem(AUTH_STATE_KEY)
        setStatus('success')
      } catch (callbackError) {
        sessionStorage.removeItem(AUTH_STATE_KEY)
        await supabase.auth.signOut().catch(() => {})
        setStatus('error')
        setError(callbackError.message || 'Sign-in could not be verified')
      }
    })
    return removeListener
  }, [])

  const startLogin = async () => {
    try {
      setError('')
      const state = createState()
      setStatus('waiting')
      await window.markitdown.openExternal(`${LOGIN_URL}?desktop=1&state=${encodeURIComponent(state)}`)
    } catch (startError) {
      sessionStorage.removeItem(AUTH_STATE_KEY)
      setStatus('error')
      setError(startError.message || 'Could not open the browser login page')
    }
  }

  return (
    <main className="min-h-screen bg-[#101010] text-[#F4F4F0] flex items-stretch">
      <section className="hidden lg:flex lg:w-[46%] p-xxl flex-col justify-between border-r border-[#454545]">
        <div>
          <div className="text-label-caps text-[#9B9B94] mb-xl">MAKEITMARK / DESKTOP</div>
          <h1 className="text-[clamp(42px,5vw,78px)] leading-[0.92] tracking-[-0.06em] font-bold max-w-lg">YOUR DOCUMENTS.<br />YOUR MACHINE.</h1>
        </div>
        <p className="text-body-md text-[#B9B9B2] max-w-sm">A focused workspace for turning files into clean Markdown with the Microsoft MarkItDown engine.</p>
      </section>
      <section className="flex-1 bg-[#F4F4F0] text-primary flex items-center justify-center p-lg md:p-xxl">
        <div className="w-full max-w-[430px]">
          <div className="text-label-caps text-secondary mb-md">DESKTOP WORKSPACE</div>
          <h2 className="text-display-lg-mobile md:text-display-lg mb-md">SIGN IN IN YOUR BROWSER</h2>
          <div className="border-t border-primary pt-lg">
            <p className="text-body-md text-secondary mb-lg">We’ll open the official MarkItDown login page in your system browser. Your password and Google sign-in never enter this desktop app.</p>
            {error && <div className="border-2 border-primary bg-primary text-on-primary p-md mb-lg text-body-md">{error}</div>}
            {status === 'checking' ? (
              <div className="border border-primary p-md text-label-caps animate-pulse">VERIFYING SESSION...</div>
            ) : status === 'success' ? (
              <div className="border border-primary p-md text-label-caps">LOGIN CONFIRMED. OPENING WORKSPACE...</div>
            ) : (
              <button onClick={startLogin} className="w-full bg-primary text-on-primary border-2 border-primary px-lg py-md text-label-caps hover:bg-transparent hover:text-primary transition-colors">
                {status === 'waiting' ? 'WAITING FOR BROWSER...' : 'CONTINUE IN BROWSER'}
              </button>
            )}
            <p className="text-code-sm text-secondary mt-lg">SECURE HANDOFF · STATE VALIDATED · SESSION VERIFIED WITH SUPABASE</p>
          </div>
        </div>
      </section>
    </main>
  )
}

function DesktopShell({ children }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const title = useMemo(() => location.pathname === '/history' ? 'CONVERSION HISTORY' : location.pathname === '/profile' ? 'ACCOUNT' : 'CONVERTER', [location.pathname])
  const logout = async () => { await signOut(); navigate('/') }

  return (
    <div className="min-h-screen bg-[#E9E9E3] text-primary flex">
      <aside className="hidden md:flex w-[238px] shrink-0 bg-[#101010] text-[#F4F4F0] p-md flex-col">
        <div className="px-sm pt-sm pb-xl border-b border-[#3B3B3B]">
          <div className="text-headline-md tracking-[0.12em] font-bold">MARKITDOWN</div>
          <div className="text-code-sm text-[#9B9B94] mt-xs">DESKTOP / LOCAL ENGINE</div>
        </div>
        <nav className="py-lg flex flex-col gap-xs">
          <NavLink to="/" end className={({ isActive }) => `px-sm py-sm text-label-caps ${isActive ? 'bg-[#F4F4F0] text-primary' : 'text-[#B9B9B2] hover:text-white'}`}>NEW CONVERSION</NavLink>
          <NavLink to="/history" className={({ isActive }) => `px-sm py-sm text-label-caps ${isActive ? 'bg-[#F4F4F0] text-primary' : 'text-[#B9B9B2] hover:text-white'}`}>HISTORY</NavLink>
          <NavLink to="/profile" className={({ isActive }) => `px-sm py-sm text-label-caps ${isActive ? 'bg-[#F4F4F0] text-primary' : 'text-[#B9B9B2] hover:text-white'}`}>ACCOUNT</NavLink>
        </nav>
        <div className="mt-auto border-t border-[#3B3B3B] pt-md">
          <div className="text-code-sm text-[#B9B9B2] truncate mb-sm" title={user.email}>{user.user_metadata?.username || user.email}</div>
          <button onClick={logout} className="w-full border border-[#777] px-sm py-sm text-label-caps text-left hover:bg-[#F4F4F0] hover:text-primary">SIGN OUT</button>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="h-[72px] bg-[#F4F4F0] border-b border-primary flex items-center justify-between px-lg">
          <div className="text-label-caps text-secondary">WORKSPACE / {title}</div>
          <div className="text-code-sm text-secondary">LOCAL CONVERSION ENABLED</div>
        </header>
        <main className="py-lg md:py-xl">{children}</main>
      </div>
    </div>
  )
}

export default function DesktopApp() {
  const { user, loading } = useAuth()
  if (loading) return <main className="min-h-screen bg-[#101010] text-[#F4F4F0] flex items-center justify-center text-label-caps animate-pulse">CHECKING SESSION...</main>
  if (!user) return <DesktopLogin />
  return <DesktopShell><Routes><Route path="/" element={<ConverterPage />} /><Route path="/history" element={<HistoryPage />} /><Route path="/profile" element={<ProfilePage />} /><Route path="*" element={<ConverterPage />} /></Routes></DesktopShell>
}
