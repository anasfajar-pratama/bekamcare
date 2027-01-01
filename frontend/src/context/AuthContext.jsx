import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    let active = true

    async function bootstrap() {
      if (!getToken()) {
        if (active) setBooting(false)
        return
      }
      try {
        const response = await api('/me')
        if (active) setUser(response.user)
      } catch {
        setToken(null)
        if (active) setUser(null)
      } finally {
        if (active) setBooting(false)
      }
    }

    bootstrap()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener('bekamcare:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('bekamcare:unauthorized', handleUnauthorized)
  }, [])

  const login = async (email, password) => {
    const response = await api('/login', {
      method: 'POST',
      body: { email, password },
      token: null,
    })
    setToken(response.token)
    setUser(response.user)
    return response.user
  }

  const logout = async () => {
    try {
      await api('/logout', { method: 'POST' })
    } catch {
      // Token mungkin sudah kedaluwarsa; tetap bersihkan sesi lokal.
    }
    setToken(null)
    setUser(null)
  }

  const value = useMemo(() => ({ user, booting, login, logout }), [user, booting])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider')
  }
  return context
}
