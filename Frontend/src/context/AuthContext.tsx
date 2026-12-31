import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  authApi,
  hasStoredRefreshToken,
  refreshSession,
  setTokens,
  setUnauthorizedHandler,
  type AuthResponse,
  type UserResponse,
} from '../api/auth.ts'

interface AuthContextValue {
  user: UserResponse | null
  isAuthenticated: boolean
  isInitializing: boolean
  setSession: (auth: AuthResponse) => void
  refreshUser: () => Promise<UserResponse | null>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null)
  const [isInitializing, setIsInitializing] = useState<boolean>(
    hasStoredRefreshToken(),
  )

  const clearSession = useCallback(() => {
    setTokens(null)
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  /* Restore real session via refresh token */
  useEffect(() => {
    if (!hasStoredRefreshToken()) {
      setIsInitializing(false)
      return
    }

    let cancelled = false
    ;(async () => {
      const session = await refreshSession()
      if (!cancelled) {
        setUser(session?.user ?? null)
        setIsInitializing(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const setSession = useCallback((auth: AuthResponse) => {
    setTokens(auth)
    setUser(auth.user)
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const latest = await authApi.me()
      setUser(latest)
      return latest
    } catch {
      return null
    }
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    clearSession()
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isInitializing,
        setSession,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
