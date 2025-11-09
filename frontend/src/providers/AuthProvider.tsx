import React, { createContext, useContext, useEffect, useState } from 'react'
import { storage } from '../lib/storage'

type AuthContextType = {
  token: string | null
  setToken: (token: string | null) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(null)

  useEffect(() => {
    const t = storage.getToken()
    if (t) setTokenState(t)
  }, [])

  const setToken = (t: string | null) => {
    setTokenState(t)
    if (t) storage.setToken(t)
    else storage.clearToken()
  }

  return <AuthContext.Provider value={{ token, setToken }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
