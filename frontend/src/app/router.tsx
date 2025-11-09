import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { PublicRoutes, ProtectedRoutes } from './routes'
import { Guard } from '../providers'

export const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoutes.Login />} />
      <Route path="/signup" element={<PublicRoutes.Signup />} />
      <Route path="/auth/callback" element={<PublicRoutes.AuthCallback />} />
      <Route path="/auth/window" element={<PublicRoutes.AuthWindow />} />

      {/* Protected with Guard */}
      <Route
        path="/dashboard"
        element={
          <Guard>
            <ProtectedRoutes.Dashboard />
          </Guard>
        }
      />
      <Route
        path="/chat"
        element={
          <Guard>
            <ProtectedRoutes.Chat />
          </Guard>
        }
      />
      <Route
        path="/signals/calendar"
        element={
          <Guard>
            <ProtectedRoutes.Signals.Calendar />
          </Guard>
        }
      />
      <Route
        path="/signals/drive"
        element={
          <Guard>
            <ProtectedRoutes.Signals.Drive />
          </Guard>
        }
      />
      <Route
        path="/signals/gmail"
        element={
          <Guard>
            <ProtectedRoutes.Signals.Gmail />
          </Guard>
        }
      />
      <Route
        path="/crm/project"
        element={
          <Guard>
            <ProtectedRoutes.CRM.Project />
          </Guard>
        }
      />
      <Route
        path="/crm/tasks"
        element={
          <Guard>
            <ProtectedRoutes.CRM.Tasks />
          </Guard>
        }
      />
      <Route
        path="/settings"
        element={
          <Guard>
            <ProtectedRoutes.Settings />
          </Guard>
        }
      />
      <Route
        path="/account"
        element={
          <Guard>
            <ProtectedRoutes.Account />
          </Guard>
        }
      />

      {/* Default: primero login */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<div>Not Found</div>} />
    </Routes>
  )
}
