import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

const isDesktopHandoff = () => !window.markitdown?.isElectron && new URLSearchParams(window.location.search).get('desktop') === '1'
const authRedirect = () => {
  if (window.markitdown?.isElectron) return 'markitdown://auth/callback'
  if (isDesktopHandoff()) {
    const state = new URLSearchParams(window.location.search).get('state')
    return `markitdown://auth/callback?state=${encodeURIComponent(state || '')}`
  }
  return window.location.origin + '/auth/callback'
}

function redirectDesktopSession(session) {
  const state = new URLSearchParams(window.location.search).get('state')
  if (!isDesktopHandoff() || !state || !session?.access_token || !session?.refresh_token) return false
  const params = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: String(session.expires_in || 3600),
    token_type: session.token_type || 'bearer',
    type: 'desktop',
  })
  window.location.href = `markitdown://auth/callback?state=${encodeURIComponent(state)}#${params.toString()}`
  return true
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        setUser(null)
      } else {
        const { data: { user: verifiedUser } } = await supabase.auth.getUser()
        setUser(verifiedUser ?? null)
      }
      setLoading(false)
    }).catch(() => {
      setUser(null)
      setLoading(false)
    })

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const signUp = async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: {
          username: username
        },
        emailRedirectTo: authRedirect(),
      }
    })
    if (error) throw error
    return data
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    redirectDesktopSession(data.session)
    return data
  }

  const signInWithGoogle = async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: authRedirect(),
      }
    })
    if (error) throw error
    if (window.markitdown?.isElectron && data?.url) await window.markitdown.openExternal(data.url)
    return data
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirect(),
    })
    if (error) throw error
  }

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  }

  const updateProfile = async (updates) => {
    const { error } = await supabase.auth.updateUser({ data: updates })
    if (error) throw error
    // Refresh user data
    const { data: { user: refreshed } } = await supabase.auth.getUser()
    setUser(refreshed)
  }

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}




