import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useSEO } from '../hooks/useSEO'

export default function ResetPasswordPage() {
  useSEO({
    title: 'Reset Password',
    description: 'Set a new password for your MarkItDown account.',
    keywords: 'reset password, set password, update password'
  })
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const { updatePassword, user } = useAuth()
  const navigate = useNavigate()

  // Supabase handles the token exchange automatically via onAuthStateChange
  // By the time the user lands here, the session should be active

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    try {
      await updatePassword(password)
      setSuccess(true)
    } catch (err) {
      setError(err.message || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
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
                Your password has been successfully updated. You can now use your new password to log in.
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
            RESET PASSWORD
          </h1>
          <div className="w-full h-[1px] bg-primary" />
        </header>

        <p className="text-body-md text-secondary mb-xl">
          Enter your new password below.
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
            <label htmlFor="new-password" className="text-label-caps text-secondary block mb-sm">
              NEW PASSWORD
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={6}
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

          <div>
            <label htmlFor="confirm-new-password" className="text-label-caps text-secondary block mb-sm">
              CONFIRM NEW PASSWORD
            </label>
            <div className="relative">
              <input
                id="confirm-new-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={6}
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

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm transition-all duration-200 ${
              loading
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-surface-container-lowest hover:text-primary'
            }`}
          >
            {loading ? 'UPDATING...' : 'UPDATE PASSWORD'}
          </button>
        </form>
      </div>
    </main>
  )
}
