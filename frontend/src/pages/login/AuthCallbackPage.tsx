import React, { useEffect } from 'react'
import { useSessionStore } from '../../store/session'
import { useToast } from '../../components/ui/use-toast'

export const AuthCallbackPage: React.FC = () => {
  const login = useSessionStore((s) => s.login)
  const { toast } = useToast()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    if (token) {
      login(token)
      // Si venimos desde un popup, avisamos al padre y cerramos.
      try {
        if (window.opener) {
          window.opener.postMessage({ type: 'auth_done' }, '*')
          toast({ title: 'Sesión iniciada', description: 'Cerrando ventana de autenticación…', variant: 'success' })
          window.close()
          return
        }
      } catch {}
      toast({ title: 'Sesión iniciada', description: 'Redirigiendo al dashboard', variant: 'success' })
      window.location.replace('/dashboard')
    } else {
      toast({ title: 'Token faltante', description: 'No se encontró el token de sesión', variant: 'error' })
    }
  }, [login, toast])

  return <div className="text-sm">Procesando autenticación...</div>
}
