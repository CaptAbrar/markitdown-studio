import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useSEO } from '../hooks/useSEO'

export default function ForgotPasswordPage() {
  useSEO({
    title: 'Forgot Password',
    description: 'Recover or reset your MarkItDown account password.',
    keywords: 'forgot password, password recovery, account reset'
  })
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const { resetPassword } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Failed to send reset email')
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="w-full max-w-[440px]">
          <div className="border border-primary p-xl">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary text-[24px]">mail</span>
              <h1 className="text-headline-lg text-primary">CHECK YOUR EMAIL</h1>
            </div>
            <div className="border-t border-primary pt-lg">
              <p className="text-body-md text-secondary mb-md">
                We&apos;ve sent a password reset link to <strong className="text-primary">{email}</strong>.
              </p>
              <p className="text-body-md text-secondary mb-lg">
                Click the link in the email to set a new password. If you don&apos;t see it, check your spam folder.
              </p>
              <div className="flex flex-col gap-md">
                <button
                  onClick={() => { setSent(false); setEmail('') }}
                  className="w-full text-label-caps text-primary border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
                >
                  TRY ANOTHER EMAIL
                </button>
                <Link
                  to="/login"
                  className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200 text-center"
                >
                  BACK TO LOGIN
                </Link>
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
          <Link to="/" className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
            BACK TO HOME
          </Link>
        </div>

        {/* Header */}
        <header className="mb-xl">
          <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-sm">
            FORGOT PASSWORD
          </h1>
          <div className="w-full h-[1px] bg-primary" />
        </header>

        <p className="text-body-md text-secondary mb-xl">
          Enter the email address associated with your account and we&apos;ll send you a link to reset your password.
        </p>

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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-lg">
          <div>
            <label htmlFor="reset-email" className="text-label-caps text-secondary block mb-sm">
              EMAIL
            </label>
            <input
              id="reset-email"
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
            disabled={loading}
            className={`w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm transition-all duration-200 ${
              loading
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-surface-container-lowest hover:text-primary'
            }`}
          >
            {loading ? 'SENDING...' : 'SEND RESET LINK'}
          </button>
        </form>

        {/* Back to login */}
        <div className="mt-xl border-t border-primary pt-lg text-center">
          <p className="text-body-md text-secondary">
            Remember your password?{' '}
            <Link
              to="/login"
              className="text-primary text-label-caps hover:underline"
            >
              LOG IN
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
