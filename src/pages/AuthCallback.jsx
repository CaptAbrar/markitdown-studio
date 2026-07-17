import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { closeDesktopHandoffWindow, redirectDesktopSession } from '../lib/desktopAuth'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [desktopComplete, setDesktopComplete] = useState(false)

  useEffect(() => {
    const closeBrowserWindow = () => {
      setDesktopComplete(true)
      closeDesktopHandoffWindow()
    }

    const applyCallbackUrl = async (callbackUrl) => {
      const hash = new URL(callbackUrl).hash
      const params = new URLSearchParams(hash.replace(/^#/, ''))
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')
      if (accessToken && refreshToken) await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
    }

    const removeListener = window.markitdown?.onAuthCallback?.((callbackUrl) => applyCallbackUrl(callbackUrl).then(() => navigate('/', { replace: true })))

    const handleAuthCallback = async () => {
      const query = new URLSearchParams(window.location.search)
      const code = query.get('code')
      let exchangeError = null

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        exchangeError = error
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (session && redirectDesktopSession(session, { closeWindow: false })) {
        closeBrowserWindow()
        return
      }
      if (!session && (exchangeError || sessionError)) throw exchangeError || sessionError

      const hash = window.location.hash
      if (hash && hash.includes('type=recovery')) {
        navigate('/reset-password', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    }

    handleAuthCallback().catch(() => navigate('/login', { replace: true }))
    return () => removeListener?.()
  }, [navigate])

  if (desktopComplete) {
    return (
      <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
        <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[6px_6px_0px_0px_#000]">
          <h1 className="text-headline-lg text-primary uppercase mb-sm">Desktop login complete</h1>
          <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
            You can close this browser window.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
      <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[6px_6px_0px_0px_#000]">
        <h1 className="text-headline-lg text-primary uppercase mb-sm">Authenticating</h1>
        <div className="w-8 h-8 border-4 border-black border-t-transparent rounded-full animate-spin mx-auto my-6"></div>
        <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
          Verifying secure session...
        </p>
      </div>
    </main>
  )
}


