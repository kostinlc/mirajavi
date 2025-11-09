import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSessionStore } from '../store/session'

export const Guard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = useSessionStore((s) => s.token)
  const location = useLocation()
  if (!token) return <Navigate to="/login" state={{ from: location }} replace />
  return <>{children}</>
}
