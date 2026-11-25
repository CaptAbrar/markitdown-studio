import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSignIn } from '@clerk/react/legacy'
import { useSEO } from '../hooks/useSEO'

function extractClerkError(err, fallback = 'Failed to process password reset') {
  const first = err?.errors?.[0]
  return first?.longMessage || first?.message || err?.message || fallback
}

export default function ForgotPasswordPage() {
  useSEO({
    title: 'Forgot Password',
    description: 'Recover or reset your MarkItDown account password.',
    keywords: 'forgot password, password recovery, account reset',
    robots: 'noindex, nofollow',
  })

  const { isLoaded, signIn, setActive } = useSignIn()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [step, setStep] = useState('request') // 'request' | 'verify' | 'done'
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleRequestCode = async (e) => {
    e.preventDefault()
    if (!isLoaded || !signIn) return
    setError(null)
    setLoading(true)

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email.trim(),
      })
      setStep('verify')
    } catch (err) {
      setError(extractClerkError(err, 'Failed to send password reset code'))
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!isLoaded || !signIn) return
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: code.trim(),
        password,
      })

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId })
        setStep('done')
      } else {
        throw new Error('Password reset could not be completed. Please try again.')
      }
    } catch (err) {
      setError(extractClerkError(err, 'Invalid code or password could not be updated'))
    } finally {
      setLoading(false)
    }
  }

  if (step === 'done') {
    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="w-full max-w-[440px]">
          <div className="border border-primary p-xl">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary text-[24px]">check_circle</span>
              <h1 className="text-headline-lg text-primary">PASSWORD UPDATED</h1>
            </div>
            <div className="border-t border-primary pt-lg">
              <p className="text-body-md text-secondary mb-lg">
                Your password has been successfully updated and you are now signed in.
              </p>
              <button
                onClick={() => navigate('/')}
                className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
              >
                GO TO CONVERTER
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (step === 'verify') {
    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="w-full max-w-[440px]">
          <div className="mb-lg">
            <button
              type="button"
              onClick={() => {
                setStep('request')
                setError(null)
              }}
              className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
              CHANGE EMAIL
            </button>
          </div>

          <header className="mb-xl">
            <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-sm">
              RESET PASSWORD
            </h1>
            <div className="w-full h-[1px] bg-primary" />
          </header>

          <p className="text-body-md text-secondary mb-xl">
            Enter the 6-digit code sent to <strong className="text-primary">{email}</strong> and choose a new password.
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

          <form onSubmit={handleResetPassword} className="space-y-lg">
            <div>
              <label htmlFor="reset-code" className="text-label-caps text-secondary block mb-sm">
                VERIFICATION CODE
              </label>
              <input
                id="reset-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                placeholder="123456"
                className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm text-body-md tracking-[0.2em] focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor="reset-new-password" className="text-label-caps text-secondary block mb-sm">
                NEW PASSWORD
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm pr-[48px] text-body-md focus:outline-none focus:ring-1 focus:ring-primary"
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

            <div>
              <label htmlFor="reset-confirm-password" className="text-label-caps text-secondary block mb-sm">
                CONFIRM NEW PASSWORD
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm pr-[48px] text-body-md focus:outline-none focus:ring-1 focus:ring-primary"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200 disabled:opacity-50"
            >
              {loading ? 'UPDATING PASSWORD...' : 'SET NEW PASSWORD'}
            </button>
          </form>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow flex items-center justify-center px-md py-xl">
      <div className="w-full max-w-[440px]">
        <div className="mb-lg">
          <Link
            to="/login"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
            BACK TO LOGIN
          </Link>
        </div>

        <header className="mb-xl">
          <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-sm">
            FORGOT PASSWORD
          </h1>
          <div className="w-full h-[1px] bg-primary" />
        </header>

        <p className="text-body-md text-secondary mb-xl">
          Enter the email address associated with your account and we&apos;ll send you a verification code to reset your password.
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

        <form onSubmit={handleRequestCode} className="space-y-lg">
          <div>
            <label htmlFor="forgot-email" className="text-label-caps text-secondary block mb-sm">
              EMAIL
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full border border-primary bg-[#F4F4F0] text-primary px-md py-sm text-body-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-secondary/50"
              placeholder="you@example.com"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !isLoaded}
            className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200 disabled:opacity-50"
          >
            {loading ? 'SENDING CODE...' : 'SEND RESET CODE'}
          </button>
        </form>
      </div>
    </main>
  )
}
