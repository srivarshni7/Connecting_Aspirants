import React, { createContext, useState, useCallback, useEffect } from 'react'
import { authService } from '../services/authService'
import { clearTokens, getRefreshToken } from '../services/api'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true) // true while checking session

  // On mount, try to restore session from refresh token
  useEffect(() => {
    const refresh = getRefreshToken()
    if (refresh) {
      authService.refresh()
        .then(data => {
          setUser(data.user)
        })
        .catch(() => {
          clearTokens()
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email, password, role) => {
    const userData = await authService.login(email, password, role)
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const value = {
    user,
    isAuthenticated: !!user,
    isAdmin:         user?.role === 'admin',
    isEmployee:      user?.role === 'employee',
    isClient:        user?.role === 'client',
    loading,
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
