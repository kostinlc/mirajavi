import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSessionStore } from '../store/session'

export const Guard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = useSessionStore((s) => s.token)
  const location = useLocation()
  const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  if (!token && !isLocalhost) return <Navigate to="/login" state={{ from: location }} replace />
  return <>{children}</>
}
