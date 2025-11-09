import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { TOAST_EVENT, type ToastBusMessage } from '../../lib/toastBus'

export type ToastMessage = {
  id?: string
  title?: string
  description?: string
  variant?: 'default' | 'success' | 'error'
  durationMs?: number
}

type ToastContextType = {
  toasts: ToastMessage[]
  toast: (msg: ToastMessage) => string
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const dismiss = useCallback((id: string) => {
    setToasts((ts) => ts.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((msg: ToastMessage) => {
    const id = crypto.randomUUID()
    const duration = msg.durationMs ?? 4000
    const payload = { ...msg, id }
    setToasts((ts) => [...ts, payload])
    if (duration > 0) setTimeout(() => dismiss(id), duration)
    return id
  }, [dismiss])

  useEffect(() => {
    setToasts((ts) => ts.filter(Boolean))
  }, [])

  // Escuchar eventos globales
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<ToastBusMessage>
      const msg = ce.detail
      if (msg) toast(msg)
    }
    window.addEventListener(TOAST_EVENT, handler as EventListener)
    return () => window.removeEventListener(TOAST_EVENT, handler as EventListener)
  }, [toast])

  return <ToastContext.Provider value={{ toasts, toast, dismiss }}>{children}</ToastContext.Provider>
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}