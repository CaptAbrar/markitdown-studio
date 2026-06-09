import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { formatFileSize, formatDate } from '../lib/utils'
import { useSEO } from '../hooks/useSEO'

export default function ProfilePage() {
  useSEO({
    title: 'Profile Settings',
    description: 'Manage your MarkItDown user profile and account preferences.',
    keywords: 'profile, account settings, user preferences'
  })
  const { user, updatePassword, signOut } = useAuth()
  const [stats, setStats] = useState({ count: 0, totalSize: 0, latest: null })
  const [loading, setLoading] = useState(true)
  
  // Password update state
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    async function fetchStats() {
      if (!user) return
      
      try {
        const { data, error } = await supabase
          .from('conversions')
          .select('file_size, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) throw error

        if (data && data.length > 0) {
          const totalSize = data.reduce((acc, curr) => acc + (curr.file_size || 0), 0)
          setStats({
            count: data.length,
            totalSize,
            latest: data[0].created_at
          })
        }
      } catch (err) {
        console.error('Error fetching stats:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [user])

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(false)

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }
    
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters')
      return
    }

    setUpdating(true)
    try {
      await updatePassword(newPassword)
      setPasswordError(null)
      setNewPassword('')
      setConfirmPassword('')
      setShowNewPassword(false)
      setShowConfirmPassword(false)
      setIsUpdatingPassword(false)
      setPasswordSuccess(true)
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password')
    } finally {
      setUpdating(false)
    }
  }

  if (!user) return null

  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      {/* Header */}
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-lg">
          PROFILE
        </h1>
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
              {!isUpdatingPassword ? (
                <button
                  onClick={() => setIsUpdatingPassword(true)}
                  className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
                >
                  CHANGE PASSWORD
                </button>
              ) : (
                <form onSubmit={handlePasswordUpdate} className="space-y-md">
                  {passwordError && (
                    <div className="bg-[#f8d7da] border border-[#f5c6cb] text-[#721c24] p-sm text-body-md">
                      {passwordError}
                    </div>
                  )}
                  
                  <div>
                    <label className="text-label-caps text-secondary block mb-xs">NEW PASSWORD</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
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
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={6}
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
                        setNewPassword('')
                        setConfirmPassword('')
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
            <h2 className="text-headline-md text-primary mb-md">SESSION</h2>
            <button
              onClick={signOut}
              className="text-label-caps text-primary border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors w-full md:w-auto text-center"
            >
              LOG OUT
            </button>
          </section>

        </div>

        {/* Right Column: Stats */}
        <div className="md:col-span-5">
          <h2 className="text-headline-md text-primary mb-md">USAGE STATS</h2>
          
          <div className="border border-primary p-md space-y-lg">
            {loading ? (
              <div className="animate-pulse text-secondary text-label-caps">LOADING STATS...</div>
            ) : (
              <>
                <div>
                  <span className="text-label-caps text-secondary block mb-xs">TOTAL CONVERSIONS</span>
                  <span className="text-display-md text-primary">{stats.count}</span>
                </div>
                
                <div className="h-[1px] w-full bg-outline-variant" />
                
                <div>
                  <span className="text-label-caps text-secondary block mb-xs">TOTAL DATA PROCESSED</span>
                  <span className="text-headline-lg text-primary">{formatFileSize(stats.totalSize)}</span>
                </div>

                <div className="h-[1px] w-full bg-outline-variant" />

                <div>
                  <span className="text-label-caps text-secondary block mb-xs">LAST CONVERSION</span>
                  <span className="text-body-lg text-primary">
                    {stats.latest ? formatDate(stats.latest) : 'Never'}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
