import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/react'
import {
  clearConversionContentCache,
  setAuthTokenProvider,
  verifyDesktopSessionToken,
} from '../lib/api'
import {
  clearDesktopToken,
  getDesktopToken,
  isElectronApp,
  rememberDesktopHandoffFromUrl,
  setDesktopToken,
} from '../lib/desktopAuth'

const AuthContext = createContext(null)

// eslint-disable-next-line react-refresh/only-export-components
export const isClerkConfigured = Boolean((import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim())

function LocalAuthProvider({ children }) {
  useEffect(() => {
    setAuthTokenProvider(null)
    return () => setAuthTokenProvider(null)
  }, [])

  const value = useMemo(
    () => ({
      user: null,
      loading: false,
      isDesktop: false,
      isLocalOnly: true,
      getAuthToken: async () => null,
      signOut: async () => {
        clearConversionContentCache()
      },
      updatePassword: async () => {
        throw new Error('Authentication is disabled in local OSS mode. Set VITE_CLERK_PUBLISHABLE_KEY to enable cloud accounts.')
      },
      updateProfile: async () => {
        throw new Error('Authentication is disabled in local OSS mode. Set VITE_CLERK_PUBLISHABLE_KEY to enable cloud accounts.')
      },
      completeDesktopSignIn: async () => {
        throw new Error('Desktop sign-in requires a configured cloud backend.')
      },
    }),
    []
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function mapClerkUser(clerkUser) {
  if (!clerkUser) return null
  const email =
    clerkUser.primaryEmailAddress?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    ''
  const username =
    clerkUser.unsafeMetadata?.username ||
    clerkUser.username ||
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') ||
    ''

  return {
    id: clerkUser.externalId || clerkUser.id,
    clerkId: clerkUser.id,
    externalId: clerkUser.externalId || null,
    email,
    imageUrl: clerkUser.hasImage ? clerkUser.imageUrl : null,
    created_at: clerkUser.createdAt
      ? new Date(clerkUser.createdAt).toISOString()
      : new Date().toISOString(),
    hasPassword: Boolean(clerkUser.passwordEnabled),
    user_metadata: {
      ...(clerkUser.unsafeMetadata || {}),
      username,
    },
    isDesktop: false,
  }
}

function mapDesktopUser(rawUser) {
  if (!rawUser) return null
  return {
    id: rawUser.id,
    clerkId: rawUser.clerkId || rawUser.id,
    email: rawUser.email || '',
    created_at: rawUser.created_at || new Date().toISOString(),
    hasPassword: false,
    user_metadata: {
      username: rawUser.username || '',
    },
    isDesktop: true,
  }
}

function WebAuthProvider({ children }) {
  const { isLoaded: authLoaded, isSignedIn, getToken } = useClerkAuth()
  const { isLoaded: userLoaded, user: clerkUser } = useUser()
  const clerk = useClerk()

  const getTokenRef = useRef(getToken)

  useEffect(() => {
    getTokenRef.current = getToken
  }, [getToken])

  useEffect(() => {
    rememberDesktopHandoffFromUrl()
  }, [])

  useEffect(() => {
    setAuthTokenProvider(async () => {
      try {
        return await getTokenRef.current()
      } catch {
        return null
      }
    })
    return () => setAuthTokenProvider(null)
  }, [])

  const loading = !authLoaded || !userLoaded
  const user = useMemo(() => (isSignedIn ? mapClerkUser(clerkUser) : null), [isSignedIn, clerkUser])

  const getAuthToken = useCallback(async () => {
    try {
      return await getTokenRef.current()
    } catch {
      return null
    }
  }, [])

  const signOut = useCallback(async () => {
    clearConversionContentCache()
    await clerk.signOut()
  }, [clerk])

  const updatePassword = useCallback(
    async (newPassword, currentPassword) => {
      if (!clerkUser) throw new Error('You must be signed in to update your password')
      const params = { newPassword }
      if (currentPassword) {
        params.currentPassword = currentPassword
      }
      await clerkUser.updatePassword(params)
    },
    [clerkUser]
  )

  const updateProfile = useCallback(
    async (updates) => {
      if (!clerkUser) throw new Error('You must be signed in to update your profile')
      await clerkUser.update({
        unsafeMetadata: {
          ...(clerkUser.unsafeMetadata || {}),
          ...updates,
        },
      })
      await clerkUser.reload()
    },
    [clerkUser]
  )

  const value = useMemo(
    () => ({
      user,
      loading,
      isDesktop: false,
      getAuthToken,
      signOut,
      updatePassword,
      updateProfile,
      completeDesktopSignIn: async () => {
        throw new Error('Desktop sign-in is only supported in the desktop app')
      },
    }),
    [user, loading, getAuthToken, signOut, updatePassword, updateProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function DesktopAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getDesktopToken()))

  useEffect(() => {
    setAuthTokenProvider(async () => getDesktopToken() || null)
    return () => setAuthTokenProvider(null)
  }, [])

  useEffect(() => {
    let active = true
    const storedToken = getDesktopToken()
    if (!storedToken) {
      return () => {
        active = false
      }
    }

    verifyDesktopSessionToken(storedToken)
      .then((res) => {
        if (!active) return
        if (res?.user?.id) {
          setUser(mapDesktopUser(res.user))
        } else {
          clearDesktopToken()
          setUser(null)
        }
      })
      .catch(() => {
        if (!active) return
        clearDesktopToken()
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const completeDesktopSignIn = useCallback(async (token) => {
    if (!token) throw new Error('Missing desktop session token')
    const res = await verifyDesktopSessionToken(token)
    if (!res?.user?.id) {
      throw new Error('The desktop session could not be verified')
    }
    setDesktopToken(token)
    clearConversionContentCache()
    const mapped = mapDesktopUser(res.user)
    setUser(mapped)
    return mapped
  }, [])

  const signOut = useCallback(async () => {
    clearDesktopToken()
    clearConversionContentCache()
    setUser(null)
  }, [])

  const getAuthToken = useCallback(async () => getDesktopToken() || null, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isDesktop: true,
      getAuthToken,
      signOut,
      updatePassword: async () => {
        throw new Error('Manage your password from the MarkItDown web profile.')
      },
      updateProfile: async () => {
        throw new Error('Manage your profile from the MarkItDown web app.')
      },
      completeDesktopSignIn,
    }),
    [user, loading, getAuthToken, signOut, completeDesktopSignIn]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function AuthProvider({ children }) {
  if (isElectronApp()) {
    return <DesktopAuthProvider>{children}</DesktopAuthProvider>
  }
  if (!isClerkConfigured) {
    return <LocalAuthProvider>{children}</LocalAuthProvider>
  }
  return <WebAuthProvider>{children}</WebAuthProvider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
