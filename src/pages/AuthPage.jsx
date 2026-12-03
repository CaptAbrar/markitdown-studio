import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSignIn, useSignUp } from '@clerk/react/legacy'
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

function extractClerkError(err, fallback = 'Authentication failed') {
  const first = err?.errors?.[0]
  return first?.longMessage || first?.message || err?.message || fallback
}

function getSafeRedirectPath(searchParams) {
  const raw = searchParams.get('redirect') || ''
  if (
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.startsWith('/login') ||
    raw.startsWith('/auth') ||
    raw.startsWith('/forgot-password') ||
    raw.startsWith('/reset-password')
  ) {
    return '/'
  }
  return raw
}

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const mode = searchParams.get('mode') === 'signup' ? 'signup' : 'login'

  useEffect(() => {
    rememberDesktopHandoffFromUrl()
  }, [])

  useSEO({
    title: mode === 'login' ? 'Login' : 'Sign Up',
    description:
      'Sign up or login to MarkItDown to keep track of your conversion history, sync with the browser extension, and unlock more features.',
    keywords: 'login, signup, user account, history sync',
    robots: 'noindex, nofollow',
  })

  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [pendingStep, setPendingStep] = useState(null) // null | 'signup_email_code' | 'signin_second_factor' | 'signin_email_code'
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [desktopComplete, setDesktopComplete] = useState(false)
  const [desktopCallbackUrl, setDesktopCallbackUrl] = useState('')
  const [copiedHandoff, setCopiedHandoff] = useState(false)

  const { user, loading: authLoading, getAuthToken } = useAuth()
  const { isLoaded: signInLoaded, signIn, setActive: setSignInActive } = useSignIn()
  const { isLoaded: signUpLoaded, signUp, setActive: setSignUpActive } = useSignUp()
  const navigate = useNavigate()

  const targetRedirect = getSafeRedirectPath(searchParams)

  const finishAuthenticatedFlow = useCallback(async () => {
    if (isDesktopHandoff()) {
      const clerkToken = await getAuthToken()
      const res = await mintDesktopSession(clerkToken)
      if (!res?.token) {
        throw new Error('Could not create desktop sign-in session')
      }
      const callbackUrl = redirectDesktopToken(res.token, { closeWindow: false })
      if (callbackUrl) {
        setDesktopCallbackUrl(callbackUrl)
        setDesktopComplete(true)
        return
      }
    }
    navigate(targetRedirect, { replace: true })
  }, [getAuthToken, navigate, targetRedirect])

  // If the user is already signed in on the web and arrives with ?desktop=1&state=..., hand off immediately
  useEffect(() => {
    if (authLoading || !user || desktopComplete) return
    let cancelled = false
    if (isDesktopHandoff()) {
      getAuthToken()
        .then((clerkToken) => mintDesktopSession(clerkToken))
        .then((res) => {
          if (cancelled) return
          if (!res?.token) throw new Error('Could not create desktop sign-in session')
          const callbackUrl = redirectDesktopToken(res.token, { closeWindow: false })
          if (callbackUrl) {
            setDesktopCallbackUrl(callbackUrl)
            setDesktopComplete(true)
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(extractClerkError(err, 'Could not complete desktop handoff'))
          }
        })
    } else {
      navigate(targetRedirect, { replace: true })
    }
    return () => {
      cancelled = true
    }
  }, [authLoading, user, desktopComplete, getAuthToken, navigate, targetRedirect])

  const handleModeSwitch = (newMode) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('mode', newMode)
    setSearchParams(nextParams, { replace: true })
    setError(null)
    setInfo(null)
    setPendingStep(null)
    setVerificationCode('')
    setPassword('')
    setConfirmPassword('')
  }

  const handleGoogleSignIn = async () => {
    if (!signInLoaded || !signIn) return
    try {
      setLoading(true)
      setError(null)
      rememberDesktopHandoffFromUrl()
      const callbackUrl = getAuthCallbackUrl()
      const redirectUrlComplete = isDesktopHandoff()
        ? callbackUrl
        : `${window.location.origin}${targetRedirect}`
      await signIn.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: callbackUrl,
        redirectUrlComplete,
      })
    } catch (err) {
      setError(extractClerkError(err, 'Failed to authenticate with Google'))
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)

    try {
      if (mode === 'signup') {
        if (!signUpLoaded || !signUp) throw new Error('Authentication is still loading. Please try again.')
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          throw new Error(
            'Username must be 3-20 characters long and can only contain letters, numbers, and underscores'
          )
        }
        if (username.toLowerCase() === email.toLowerCase()) {
          throw new Error('Username cannot be the same as your email')
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match')
        }
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters')
        }

        const result = await signUp.create({
          emailAddress: email.trim(),
          password,
          unsafeMetadata: { username },
        })

        if (result.status === 'complete') {
          await setSignUpActive({ session: result.createdSessionId })
          await finishAuthenticatedFlow()
          return
        }

        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
        setPendingStep('signup_email_code')
        setInfo(`We sent a 6-digit verification code to ${email.trim()}.`)
      } else {
        if (!signInLoaded || !signIn) throw new Error('Authentication is still loading. Please try again.')
        const result = await signIn.create({
          identifier: email.trim(),
          password,
        })

        if (result.status === 'complete') {
          await setSignInActive({ session: result.createdSessionId })
          await finishAuthenticatedFlow()
          return
        }

        if (result.status === 'needs_second_factor') {
          const emailFactor = result.supportedSecondFactors?.find((f) => f.strategy === 'email_code')
          if (emailFactor) {
            await signIn.prepareSecondFactor({
              strategy: 'email_code',
              emailAddressId: emailFactor.emailAddressId,
            })
            setPendingStep('signin_second_factor')
            setInfo(`New device verification required. We sent a 6-digit code to ${email.trim()}.`)
            return
          }
        }

        if (result.status === 'needs_first_factor') {
          const emailFactor = result.supportedFirstFactors?.find((f) => f.strategy === 'email_code')
          if (emailFactor) {
            await signIn.prepareFirstFactor({
              strategy: 'email_code',
              emailAddressId: emailFactor.emailAddressId,
            })
            setPendingStep('signin_email_code')
            setInfo(`We sent a 6-digit sign-in code to ${email.trim()}.`)
            return
          }
        }

        throw new Error('Additional verification is required to complete sign-in.')
      }
    } catch (err) {
      setError(extractClerkError(err))
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const code = verificationCode.trim()
      if (!code) throw new Error('Please enter the 6-digit verification code')

      if (pendingStep === 'signup_email_code') {
        const result = await signUp.attemptEmailAddressVerification({ code })
        if (result.status !== 'complete') {
          throw new Error('Verification could not be completed. Please check the code and try again.')
        }
        await setSignUpActive({ session: result.createdSessionId })
        await finishAuthenticatedFlow()
      } else if (pendingStep === 'signin_second_factor') {
        const result = await signIn.attemptSecondFactor({
          strategy: 'email_code',
          code,
        })
        if (result.status !== 'complete') {
          throw new Error('Verification could not be completed. Please check the code and try again.')
        }
        await setSignInActive({ session: result.createdSessionId })
        await finishAuthenticatedFlow()
      } else if (pendingStep === 'signin_email_code') {
        const result = await signIn.attemptFirstFactor({
          strategy: 'email_code',
          code,
        })
        if (result.status !== 'complete') {
          throw new Error('Verification could not be completed. Please check the code and try again.')
        }
        await setSignInActive({ session: result.createdSessionId })
        await finishAuthenticatedFlow()
      }
    } catch (err) {
      setError(extractClerkError(err, 'Invalid verification code'))
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    setError(null)
    setLoading(true)
    try {
      if (pendingStep === 'signup_email_code') {
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      } else if (pendingStep === 'signin_second_factor') {
        await signIn.prepareSecondFactor({ strategy: 'email_code' })
      } else if (pendingStep === 'signin_email_code') {
        const emailFactor = signIn.supportedFirstFactors?.find((f) => f.strategy === 'email_code')
        await signIn.prepareFirstFactor({
          strategy: 'email_code',
          emailAddressId: emailFactor?.emailAddressId,
        })
      }
      setInfo(`A new verification code has been sent to ${email.trim()}.`)
    } catch (err) {
      setError(extractClerkError(err, 'Could not resend verification code'))
    } finally {
      setLoading(false)
    }
  }

  if (desktopComplete) {
    const copyDesktopCallback = async () => {
      if (!desktopCallbackUrl) return
      try {
        await navigator.clipboard.writeText(desktopCallbackUrl)
        setCopiedHandoff(true)
        setTimeout(() => setCopiedHandoff(false), 2500)
      } catch {
        setError('Could not copy automatically. Use the button below to re-open the desktop app.')
      }
    }

    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="border-2 border-primary bg-white p-xl max-w-md w-full text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-md">
          <span className="material-symbols-outlined text-[36px] text-primary block">check_circle</span>
          <h1 className="text-headline-lg text-primary uppercase">Desktop Login Complete</h1>
          <p className="text-body-md text-secondary font-mono text-[11px] uppercase tracking-widest">
            Returning you to MarkItDown Desktop. You can close this browser window once signed in.
          </p>
          {desktopCallbackUrl && (
            <div className="border-t border-primary pt-md space-y-xs text-left">
              <p className="text-xs font-mono text-secondary">
                Desktop app did not open automatically? Re-launch or copy the handoff link and paste it in the desktop app&apos;s manual fallback box:
              </p>
              <div className="flex flex-col sm:flex-row gap-xs">
                <a
                  href={desktopCallbackUrl}
                  className="flex-1 text-center bg-primary text-on-primary border border-primary px-sm py-xs text-xs font-mono font-bold hover:bg-[#FF6B00] hover:text-black transition-colors"
                >
                  OPEN DESKTOP APP
                </a>
                <button
                  type="button"
                  onClick={copyDesktopCallback}
                  className="flex-1 text-center bg-[#F4F4F0] text-primary border border-primary px-sm py-xs text-xs font-mono font-bold hover:bg-primary hover:text-white transition-colors cursor-pointer"
                >
                  {copiedHandoff ? 'HANDOFF URL COPIED!' : 'COPY DESKTOP HANDOFF URL'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => closeDesktopHandoffWindow(0)}
                className="w-full text-center text-[11px] font-mono underline text-secondary hover:text-primary pt-xs cursor-pointer"
              >
                Close this tab
              </button>
            </div>
          )}
        </div>
      </main>
    )
  }

  if (pendingStep) {
    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="w-full max-w-[440px]">
          <div className="border border-primary p-xl bg-[#F4F4F0] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary text-[24px]">mark_email_read</span>
              <h1 className="text-headline-lg text-primary">VERIFY YOUR EMAIL</h1>
            </div>
            <div className="border-t border-primary pt-lg">
              <p className="text-body-md text-secondary mb-lg">
                {info || `Enter the 6-digit verification code sent to ${email}.`}
              </p>

              {error && (
                <div className="mb-lg border border-primary bg-primary text-on-primary p-md flex justify-between items-start">
                  <div>
                    <span className="text-label-caps flex items-center gap-xs mb-xs">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                      ERROR
                    </span>
                    <p className="text-body-md">{error}</p>
                  </div>
                  <button
                    onClick={() => setError(null)}
                    className="text-on-primary hover:opacity-70 transition-opacity ml-md shrink-0"
                    aria-label="Dismiss error"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="space-y-lg">
                <div>
                  <label htmlFor="verify-code" className="text-label-caps text-secondary block mb-sm">
                    VERIFICATION CODE
                  </label>
                  <input
                    id="verify-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    required
                    maxLength={8}
                    placeholder="123456"
                    className="w-full border border-primary bg-white text-primary px-md py-sm text-headline-md tracking-[0.3em] text-center focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200 disabled:opacity-50"
                >
                  {loading ? 'VERIFYING...' : 'VERIFY & CONTINUE'}
                </button>
              </form>

              <div className="flex justify-between items-center mt-lg pt-md border-t border-outline-variant">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={loading}
                  className="text-label-caps text-secondary hover:text-primary transition-colors text-xs"
                >
                  RESEND CODE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingStep(null)
                    setVerificationCode('')
                    setError(null)
                    setInfo(null)
                  }}
                  className="text-label-caps text-secondary hover:text-primary transition-colors text-xs"
                >
                  BACK
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow flex items-center justify-center px-md py-xl">
      <div className="w-full max-w-[440px]">
        {/* Back Link */}
        <div className="mb-lg">
          <Link
            to="/"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
            BACK TO HOME
          </Link>
        </div>

        {/* Header */}
        <header className="mb-md">
          <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-sm">
            {mode === 'login' ? 'LOGIN' : 'SIGN UP'}
          </h1>
          <div className="w-full h-[1px] bg-primary" />
        </header>

        {/* Top Prominent Auth Mode Switcher */}
        <div className="grid grid-cols-2 border border-primary mb-lg bg-surface-container-lowest shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <button
            type="button"
            onClick={() => handleModeSwitch('login')}
            className={`py-md text-label-caps transition-all text-center tracking-widest ${
              mode === 'login'
                ? 'bg-primary text-on-primary font-bold'
                : 'bg-transparent text-secondary hover:text-primary hover:bg-[#eaeae6]'
            }`}
          >
            LOG IN
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('signup')}
            className={`py-md text-label-caps transition-all text-center border-l border-primary tracking-widest ${
              mode === 'signup'
                ? 'bg-primary text-on-primary font-bold'
                : 'bg-transparent text-secondary hover:text-primary hover:bg-[#eaeae6]'
            }`}
          >
            SIGN UP
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-lg border border-primary bg-primary text-on-primary p-md flex justify-between items-start">
            <div>
              <span className="text-label-caps flex items-center gap-xs mb-xs">
                <span className="material-symbols-outlined text-[16px]">close</span>
                ERROR
              </span>
              <p className="text-body-md">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-on-primary hover:opacity-70 transition-opacity ml-md shrink-0"
              aria-label="Dismiss error"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        )}

        {/* Google Auth */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || !signInLoaded}
          className="w-full bg-white border border-primary text-primary text-label-caps px-md py-sm transition-all duration-100 hover:bg-[#f4f4f0] flex items-center justify-center gap-sm disabled:opacity-50 disabled:cursor-not-allowed shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px]"
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            className="w-5 h-5"
          />
          CONTINUE WITH GOOGLE
        </button>

        {/* Divider */}
        <div className="relative my-lg flex items-center justify-center">
          <div className="w-full h-[1px] bg-primary" />
          <span className="absolute bg-[#F4F4F0] px-sm text-label-caps text-secondary text-xs">OR</span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-lg">
          <div>
            <label htmlFor="auth-email" className="text-label-caps text-secondary block mb-sm">
              EMAIL
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm text-body-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-secondary/50"
              placeholder="you@example.com"
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-username" className="text-label-caps text-secondary block mb-sm">
                USERNAME
              </label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.trim())}
                required
                autoComplete="username"
                minLength={3}
                maxLength={20}
                className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm text-body-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-secondary/50"
                placeholder="johndoe"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="text-label-caps text-secondary block mb-sm">
              PASSWORD
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'signup' ? 8 : 6}
                className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm pr-[48px] text-body-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-secondary/50"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-0 h-full px-sm flex items-center justify-center text-secondary hover:text-primary transition-colors focus:outline-none"
                tabIndex="-1"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-confirm-password" className="text-label-caps text-secondary block mb-sm">
                CONFIRM PASSWORD
              </label>
              <div className="relative">
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  minLength={8}
                  className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm pr-[48px] text-body-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-secondary/50"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-0 top-0 h-full px-sm flex items-center justify-center text-secondary hover:text-primary transition-colors focus:outline-none"
                  tabIndex="-1"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showConfirmPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && <div id="clerk-captcha" />}

          {mode === 'login' && (
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-label-caps text-secondary hover:text-primary transition-colors text-sm"
              >
                FORGOT PASSWORD?
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm transition-all duration-200 ${
              loading
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-surface-container-lowest hover:text-primary'
            }`}
          >
            {loading
              ? mode === 'login'
                ? 'SIGNING IN...'
                : 'CREATING ACCOUNT...'
              : mode === 'login'
                ? 'SIGN IN'
                : 'CREATE ACCOUNT'}
          </button>
        </form>
      </div>
    </main>
  )
}
