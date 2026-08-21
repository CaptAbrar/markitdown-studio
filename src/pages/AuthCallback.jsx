import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { closeDesktopHandoffWindow, redirectDesktopSession } from '../lib/desktopAuth'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [desktopComplete, setDesktopComplete] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true

    const handleCallback = async () => {
      try {
        // 1. Check for PKCE Authorization Code (?code=...)
        const searchParams = new URLSearchParams(window.location.search)
        const code = searchParams.get('code')
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
          if (exchangeError) throw exchangeError
        }

        // 2. Check for Implicit Flow Hash Fragment (#access_token=...&refresh_token=...)
        const hash = window.location.hash
        if (hash && hash.includes('access_token')) {
          const hashParams = new URLSearchParams(hash.replace(/^#/, ''))
          const accessToken = hashParams.get('access_token')
          const refreshToken = hashParams.get('refresh_token')
          if (accessToken && refreshToken) {
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
            if (setSessionError) {
              console.warn('Set session warning:', setSessionError)
            }
          }
        }

        // 3. Retrieve verified session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError

        if (session) {
          // If this session is for desktop companion app handoff
          if (redirectDesktopSession(session, { closeWindow: false })) {
            if (isMounted) setDesktopComplete(true)
            closeDesktopHandoffWindow()
            return
          }

          // Handle password recovery vs standard sign in
          if (hash && hash.includes('type=recovery')) {
            if (isMounted) navigate('/reset-password', { replace: true })
          } else {
            if (isMounted) navigate('/', { replace: true })
          }
        } else {
          // If session is still resolving asynchronously, wait for onAuthStateChange
          const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
            if (newSession && isMounted) {
              subscription.unsubscribe()
              if (redirectDesktopSession(newSession, { closeWindow: false })) {
                setDesktopComplete(true)
                closeDesktopHandoffWindow()
                return
              }
              if (window.location.hash?.includes('type=recovery')) {
                navigate('/reset-password', { replace: true })
              } else {
                navigate('/', { replace: true })
              }
            }
          })

          // Timeout fallback to ensure we never get stuck indefinitely
          setTimeout(() => {
            if (isMounted) {
              subscription.unsubscribe()
              navigate('/', { replace: true })
            }
          }, 2500)
        }
      } catch (err) {
        console.error('Auth callback error:', err)
        if (isMounted) {
          setError(err.message || 'Authentication failed')
          setTimeout(() => navigate('/login', { replace: true }), 2000)
        }
      }
    }

    handleCallback()

    return () => {
      isMounted = false
    }
  }, [navigate])

  if (desktopComplete) {
    return (
      <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
        <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <span className="material-symbols-outlined text-[36px] text-primary mb-sm">check_circle</span>
          <h1 className="text-headline-lg text-primary uppercase mb-sm">Desktop Login Complete</h1>
          <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
            You can close this browser window.
          </p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
        <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <span className="material-symbols-outlined text-[36px] text-red-600 mb-sm">error</span>
          <h1 className="text-headline-lg text-primary uppercase mb-sm">Authentication Error</h1>
          <p className="text-body-md text-secondary text-sm mb-md">{error}</p>
          <p className="text-code-md text-secondary text-xs">Redirecting to login...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
      <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <h1 className="text-headline-lg text-primary uppercase mb-sm">AUTHENTICATING</h1>
        <div className="w-8 h-8 border-4 border-black border-t-transparent animate-spin mx-auto my-6"></div>
        <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
          Verifying secure session...
        </p>
      </div>
    </main>
  )
}
