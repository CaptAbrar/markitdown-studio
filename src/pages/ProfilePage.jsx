import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { fetchConversionStats } from '../lib/api'
import { formatFileSize, formatDate } from '../lib/utils'
import { useSEO } from '../hooks/useSEO'
import { useLanguage } from '../context/LanguageContext'
import { isElectronApp } from '../lib/desktopAuth'
import ReviewSection from '../components/ReviewSection'

export default function ProfilePage() {
  useSEO({
    title: 'Profile Settings',
    description: 'Manage your MarkItDown user profile and account preferences.',
    keywords: 'profile, account settings, user preferences',
    robots: 'noindex, nofollow',
  })
  const { user, updatePassword, signOut } = useAuth()
  const { t } = useLanguage()
  const isDesktop = isElectronApp()
  const [stats, setStats] = useState({ count: 0, totalSize: 0, latest: null })
  const [loading, setLoading] = useState(true)

  // Password update state
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    let active = true
    async function fetchStats() {
      if (!user) return
      try {
        const data = await fetchConversionStats()
        if (!active) return
        setStats({
          count: data.count || 0,
          totalSize: data.totalSize || 0,
          latest: data.latest || null,
        })
      } catch (err) {
        console.error('Error fetching stats:', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchStats()
    return () => {
      active = false
    }
  }, [user])

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(false)

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }

    setUpdating(true)
    try {
      await updatePassword(newPassword, user?.hasPassword ? currentPassword : undefined)
      setPasswordError(null)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowCurrentPassword(false)
      setShowNewPassword(false)
      setShowConfirmPassword(false)
      setIsUpdatingPassword(false)
      setPasswordSuccess(true)
    } catch (err) {
      const msg = err?.errors?.[0]?.longMessage || err?.errors?.[0]?.message || err?.message
      setPasswordError(msg || 'Failed to update password')
    } finally {
      setUpdating(false)
    }
  }

  if (!user) return null

  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      {/* Header */}
      <header className="mb-xl border-b border-primary pb-sm flex flex-col sm:flex-row sm:items-end justify-between gap-md">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase">
          PROFILE
        </h1>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-xs self-start sm:self-auto text-label-caps text-primary bg-white border border-primary px-md py-sm shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none hover:bg-primary hover:text-on-primary transition-all duration-150"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          BACK TO CONVERTER
        </Link>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-xl">
        {/* Left Column: Account Details & Actions */}
        <div className="md:col-span-7 space-y-xl">
          <section>
            <h2 className="text-headline-md text-primary mb-md">ACCOUNT DETAILS</h2>
            <div className="border border-primary p-md space-y-md">
              <div>
                <span className="text-label-caps text-secondary block mb-xs">EMAIL</span>
                <span className="text-body-lg text-primary">{user.email}</span>
              </div>

              {user.user_metadata?.username && (
                <div>
                  <span className="text-label-caps text-secondary block mb-xs">USERNAME</span>
                  <span className="text-body-lg text-primary">{user.user_metadata.username}</span>
                </div>
              )}

              <div>
                <span className="text-label-caps text-secondary block mb-xs">ACCOUNT CREATED</span>
                <span className="text-body-md text-primary">
                  {new Date(user.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-headline-md text-primary mb-md">SECURITY</h2>
            <div className="border border-primary p-md">
              {isDesktop ? (
                <div className="space-y-md">
                  <p className="text-body-md text-secondary">
                    Manage your password and account security settings on the MarkItDown web app.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.markitdown?.openExternal('https://markitdown.neosparkx.com/profile')}
                    className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
                  >
                    MANAGE SECURITY ON WEB
                  </button>
                </div>
              ) : !isUpdatingPassword ? (
                <button
                  onClick={() => setIsUpdatingPassword(true)}
                  className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
                >
                  {user.hasPassword ? 'CHANGE PASSWORD' : 'SET PASSWORD'}
                </button>
              ) : (
                <form onSubmit={handlePasswordUpdate} className="space-y-md">
                  {passwordError && (
                    <div className="bg-[#f8d7da] border border-[#f5c6cb] text-[#721c24] p-sm text-body-md">
                      {passwordError}
                    </div>
                  )}

                  {user.hasPassword && (
                    <div>
                      <label className="text-label-caps text-secondary block mb-xs">CURRENT PASSWORD</label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          required
                          autoComplete="current-password"
                          className="w-full border border-primary bg-[#F4F4F0] text-primary px-sm py-sm pr-[48px] focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-0 top-0 h-full px-sm flex items-center justify-center text-secondary hover:text-primary transition-colors focus:outline-none"
                          tabIndex="-1"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {showCurrentPassword ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-label-caps text-secondary block mb-xs">NEW PASSWORD</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className="w-full border border-primary bg-[#F4F4F0] text-primary px-sm py-sm pr-[48px] focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-0 top-0 h-full px-sm flex items-center justify-center text-secondary hover:text-primary transition-colors focus:outline-none"
                        tabIndex="-1"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {showNewPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-label-caps text-secondary block mb-xs">CONFIRM NEW PASSWORD</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className="w-full border border-primary bg-[#F4F4F0] text-primary px-sm py-sm pr-[48px] focus:outline-none focus:ring-1 focus:ring-primary"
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

                  <div className="flex gap-md pt-sm">
                    <button
                      type="submit"
                      disabled={updating}
                      className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors disabled:opacity-50"
                    >
                      {updating ? 'SAVING...' : 'SAVE PASSWORD'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUpdatingPassword(false)
                        setPasswordError(null)
                        setCurrentPassword('')
                        setNewPassword('')
                        setConfirmPassword('')
                        setShowCurrentPassword(false)
                        setShowNewPassword(false)
                        setShowConfirmPassword(false)
                      }}
                      className="text-label-caps text-primary border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      CANCEL
                    </button>
                  </div>
                </form>
              )}

              {passwordSuccess && !isUpdatingPassword && (
                <div className="mt-md text-primary text-body-md flex items-center gap-sm">
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  Password updated successfully.
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-headline-md text-primary mb-md">{t('profile.session')}</h2>
            <button
              onClick={signOut}
              className="text-label-caps text-primary border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors w-full md:w-auto text-center"
            >
              {t('profile.logout')}
            </button>
          </section>
        </div>

        {/* Right Column: Stats */}
        <div className="md:col-span-5">
          <h2 className="text-headline-md text-primary mb-md">{t('profile.usageStats')}</h2>

          <div className="border border-primary p-md space-y-lg">
            {loading ? (
              <div className="animate-pulse text-secondary text-label-caps">LOADING STATS...</div>
            ) : (
              <>
                <div>
                  <span className="text-label-caps text-secondary block mb-xs">{t('profile.totalConversions')}</span>
                  <span className="text-display-md text-primary">{stats.count}</span>
                </div>

                <div className="h-[1px] w-full bg-outline-variant" />

                <div>
                  <span className="text-label-caps text-secondary block mb-xs">{t('profile.totalData')}</span>
                  <span className="text-headline-lg text-primary">{formatFileSize(stats.totalSize)}</span>
                </div>

                <div className="h-[1px] w-full bg-outline-variant" />

                <div>
                  <span className="text-label-caps text-secondary block mb-xs">{t('profile.lastConversion')}</span>
                  <span className="text-body-lg text-primary">
                    {stats.latest ? formatDate(stats.latest) : t('profile.never')}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ReviewSection compact={isDesktop} />
    </main>
  )
}
