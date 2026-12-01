import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthenticateWithRedirectCallback } from '@clerk/react'
import { useAuth } from '../hooks/useAuth'
import { useSEO } from '../hooks/useSEO'
import { mintDesktopSession } from '../lib/api'
import {
  closeDesktopHandoffWindow,
  getAuthCallbackUrl,
  isDesktopHandoff,
  redirectDesktopToken,
  rememberDesktopHandoffFromUrl,
} from '../lib/desktopAuth'

export default function AuthCallback() {
  useSEO({
    title: 'Completing Sign In',
    description: 'Verifying your MarkItDown authentication session.',
    robots: 'noindex, nofollow',
  })
  const navigate = useNavigate()
  const { user, loading, getAuthToken } = useAuth()
  const [desktopComplete, setDesktopComplete] = useState(false)
  const [error, setError] = useState(null)
  const handoffStartedRef = useRef(false)

  useEffect(() => {
    rememberDesktopHandoffFromUrl()
  }, [])

  const hasOAuthParams =
    window.location.search.includes('__clerk') ||
    window.location.search.includes('code=') ||
    window.location.hash.includes('__clerk')

  const params = new URLSearchParams(window.location.search)
  const rawRedirect = params.get('redirect') || ''
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
      ? rawRedirect
      : '/'

  const isDesktopFlow = isDesktopHandoff()
  const redirectTarget = isDesktopFlow ? getAuthCallbackUrl() : safeRedirect

  useEffect(() => {
    if (loading || !user || handoffStartedRef.current) return

    if (isDesktopHandoff()) {
      handoffStartedRef.current = true
      getAuthToken()
        .then((clerkToken) => mintDesktopSession(clerkToken))
        .then((res) => {
          if (!res?.token) throw new Error('Desktop session token could not be created')
          if (redirectDesktopToken(res.token, { closeWindow: false })) {
            setDesktopComplete(true)
            closeDesktopHandoffWindow()
          }
        })
        .catch((err) => {
          setError(err?.message || 'Could not hand off session to desktop app')
        })
    } else if (!hasOAuthParams) {
      navigate(safeRedirect, { replace: true })
    }
  }, [loading, user, getAuthToken, hasOAuthParams, navigate, safeRedirect])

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
          <button
            onClick={() => navigate('/login', { replace: true })}
            className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
          >
            BACK TO LOGIN
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow flex flex-col items-center justify-center px-md py-xl">
      <div className="border border-black bg-white p-8 max-w-sm w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <span className="material-symbols-outlined text-[36px] text-primary mb-sm block animate-pulse">
          sync
        </span>
        <h1 className="text-headline-lg text-primary uppercase mb-sm">Completing Sign In</h1>
        <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
          Verifying your account...
        </p>
      </div>
      {!user && (
        <AuthenticateWithRedirectCallback
          signInFallbackRedirectUrl={redirectTarget}
          signUpFallbackRedirectUrl={redirectTarget}
          signInForceRedirectUrl={redirectTarget}
          signUpForceRedirectUrl={redirectTarget}
        />
      )}
    </main>
  )
}
