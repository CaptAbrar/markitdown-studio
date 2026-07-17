import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { useSEO } from '../hooks/useSEO'

export default function AuthPage() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  useSEO({
    title: mode === 'login' ? 'Login' : 'Sign Up',
    description: 'Sign up or login to MarkItDown to keep track of your conversion history, sync with the browser extension, and unlock more features.',
    keywords: 'login, signup, user account, history sync'
  })
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [signupSuccess, setSignupSuccess] = useState(false)

  const { signIn, signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (mode === 'signup') {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          throw new Error('Username must be 3-20 characters long and can only contain letters, numbers, and underscores')
        }
        if (username.toLowerCase() === email.toLowerCase()) {
          throw new Error('Username cannot be the same as your email')
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match')
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters')
        }
        
        // Check uniqueness
        const { count, error: checkError } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .ilike('username', username)
          
        if (checkError && checkError.code !== '42P01') {
           // Ignore 42P01 (table not found) to allow local dev to proceed before migrations
           console.error('Check error', checkError)
        } else if (count > 0) {
          throw new Error('Username is already taken')
        }

        await signUp(email, password, username)
        setSignupSuccess(true)
      } else {
        await signIn(email, password)
        if (!new URLSearchParams(window.location.search).has('desktop')) navigate('/')
      }
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  if (signupSuccess) {
    return (
      <main className="flex-grow flex items-center justify-center px-md py-xl">
        <div className="w-full max-w-[440px]">
          <div className="border border-primary p-xl">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary text-[24px]">check_circle</span>
              <h1 className="text-headline-lg text-primary">CHECK YOUR EMAIL</h1>
            </div>
            <div className="border-t border-primary pt-lg">
              <p className="text-body-md text-secondary mb-lg">
                We&apos;ve sent a confirmation link to <strong className="text-primary">{email}</strong>.
                Please check your inbox and click the link to activate your account.
              </p>
              <button
                onClick={() => {
                  setSignupSuccess(false)
                  setMode('login')
                  setPassword('')
                  setConfirmPassword('')
                  setUsername('')
                  setShowPassword(false)
                  setShowConfirmPassword(false)
                }}
                className="w-full text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
              >
                BACK TO LOGIN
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
            {!showEmailForm ? 'WELCOME' : (mode === 'login' ? 'LOGIN' : 'SIGN UP')}
          </h1>
          <div className="w-full h-[1px] bg-primary" />
        </header>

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

        {!showEmailForm ? (
          <div className="flex flex-col gap-md">
            <button
              type="button"
              onClick={async () => {
                try {
                  setLoading(true)
                  setError(null)
                  await signInWithGoogle()
                } catch (err) {
                  setError(err.message || 'Failed to authenticate with Google')
                  setLoading(false)
                }
              }}
              disabled={loading}
              className="w-full bg-white border border-primary text-primary text-label-caps px-md py-sm transition-all duration-100 hover:bg-[#f4f4f0] flex items-center justify-center gap-sm disabled:opacity-50 disabled:cursor-not-allowed shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px]"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
              CONTINUE WITH GOOGLE
            </button>
            
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="w-full text-label-caps text-primary bg-transparent border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
            >
              CONTINUE WITH EMAIL
            </button>
          </div>
        ) : (
          <>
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
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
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

              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="text-label-caps text-secondary block mb-sm">
                    CONFIRM PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm-password"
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
              )}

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
                  ? (mode === 'login' ? 'SIGNING IN...' : 'CREATING ACCOUNT...')
                  : (mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT')
                }
              </button>
            </form>

            {/* Toggle */}
            <div className="mt-xl border-t border-primary pt-lg text-center flex flex-col gap-md">
              {mode === 'login' ? (
                <p className="text-body-md text-secondary">
                  Don&apos;t have an account?{' '}
                  <button
                    onClick={() => { setMode('signup'); setError(null) }}
                    className="text-primary text-label-caps hover:underline"
                  >
                    SIGN UP
                  </button>
                </p>
              ) : (
                <p className="text-body-md text-secondary">
                  Already have an account?{' '}
                  <button
                    onClick={() => { setMode('login'); setError(null) }}
                    className="text-primary text-label-caps hover:underline"
                  >
                    LOG IN
                  </button>
                </p>
              )}
              <button
                onClick={() => { setShowEmailForm(false); setError(null); }}
                className="text-secondary text-label-caps hover:text-primary transition-colors inline-flex items-center justify-center gap-xs mt-sm"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                OTHER LOGIN OPTIONS
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
