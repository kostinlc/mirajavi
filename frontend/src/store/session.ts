import { create } from 'zustand'
import { storage } from '../lib/storage'

type BasicUser = {
  id?: string
  email?: string
  name?: string
}

type SessionState = {
  token: string | null
  user: BasicUser | null
  setToken: (t: string | null) => void
  login: (t: string, user?: BasicUser) => void
  logout: () => void
  lastLoginAt?: number | null
}

export const useSessionStore = create<SessionState>((set) => ({
  token: typeof window !== 'undefined' ? storage.getToken() : null,
  user: null,
  lastLoginAt: null,
  setToken: (t) => {
    try {
      if (t) storage.setToken(t)
      else storage.clearToken()
    } catch {}
    set({ token: t })
  },
  login: (t, user) => {
    try {
      storage.setToken(t)
    } catch {}
    set({ token: t, user: user ?? null, lastLoginAt: Date.now() })
  },
  logout: () => {
    try {
      storage.clearToken()
    } catch {}
    set({ token: null, user: null, lastLoginAt: null })
  },
}))
