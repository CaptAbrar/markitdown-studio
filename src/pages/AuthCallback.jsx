import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    const applyCallbackUrl = async (callbackUrl) => {
      const hash = new URL(callbackUrl).hash
      const params = new URLSearchParams(hash.replace(/^#/, ''))
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')
      if (accessToken && refreshToken) await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
    }

    const removeListener = window.markitdown?.onAuthCallback?.((callbackUrl) => applyCallbackUrl(callbackUrl).then(() => navigate('/', { replace: true })))
    // Supabase auth listener automatically handles parsing the hash and setting the session.
    // We just need to check the hash to see if it's a password recovery flow.
    const handleAuthCallback = async () => {
      // Small delay to let Supabase process the URL hash and establish the session
      setTimeout(() => {
        const hash = window.location.hash
        
        // Check if this callback was triggered by a password reset link
        if (hash && hash.includes('type=recovery')) {
          navigate('/reset-password', { replace: true })
        } else {
          // Standard magic link or email confirmation
          navigate('/', { replace: true })
        }
      }, 500)
    }

    handleAuthCallback()
    return () => removeListener?.()
  }, [navigate])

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


