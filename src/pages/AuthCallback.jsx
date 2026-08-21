import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { closeDesktopHandoffWindow, redirectDesktopSession } from '../lib/desktopAuth'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [desktopComplete, setDesktopComplete] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let settled = false

    const finish = (session) => {
      if (settled) return
      settled = true

      if (!session) {
        navigate('/', { replace: true })
        return
      }

      // Desktop companion handoff
      if (redirectDesktopSession(session, { closeWindow: false })) {
        setDesktopComplete(true)
        closeDesktopHandoffWindow()
        return
      }

      // Password recovery link
      const hash = window.location.hash
      if (hash && hash.includes('type=recovery')) {
        navigate('/reset-password', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    }

    // With detectSessionInUrl: true + flowType: 'implicit', Supabase will
    // automatically parse the #access_token hash and fire SIGNED_IN.
    // We just listen for it.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        finish(session)
      } else if (event === 'SIGNED_OUT') {
        if (!settled) {
          settled = true
          navigate('/login', { replace: true })
        }
      }
    })

    // Also check if session already exists (e.g. page refresh)
    supabase.auth.getSession().then(({ data: { session }, error: err }) => {
      if (err) {
        if (!settled) {
          settled = true
          setError(err.message)
          setTimeout(() => navigate('/login', { replace: true }), 2000)
        }
        return
      }
      if (session) finish(session)
    })

    // Safety timeout so page never stays blank
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true
        navigate('/', { replace: true })
      }
    }, 5000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, [navigate])

  if (desktopComplete) {
    return (
      <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
        <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <span className="material-symbols-outlined text-[36px] text-primary mb-sm block">check_circle</span>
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
          <span className="material-symbols-outlined text-[36px] text-red-600 mb-sm block">error</span>
          <h1 className="text-headline-lg text-primary uppercase mb-sm">Authentication Error</h1>
          <p className="text-body-md text-secondary text-sm mb-md">{error}</p>
          <p className="text-label-caps text-secondary">Redirecting to login...</p>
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
