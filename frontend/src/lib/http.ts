import { useSessionStore } from '../store/session'
import { emitToast } from './toastBus'

const baseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

export async function apiFetch(path: string, init: RequestInit = {}) {
  const token = useSessionStore.getState().token
  const headers = new Headers(init.headers || {})
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  try {
    const res = await fetch(`${baseUrl ?? ''}${path}`, { ...init, headers })
    // No cerrar sesión globalmente por cualquier 401.
    // Solo forzar logout si el endpoint de autenticación falla.
    if (res.status === 401) {
      const isAuthMe = path.startsWith('/auth/me')
      if (isAuthMe) {
        emitToast({ title: 'Sesión expirada', description: 'Vuelve a iniciar sesión', variant: 'error' })
        useSessionStore.getState().logout()
        window.location.replace('/login')
        return
      }
      // Para otros 401 (p. ej., integraciones no conectadas), no hacer logout.
      // Deja que los llamados específicos manejen el error y la UI muestre estados vacíos.
    }
    if (res.status === 429) {
      emitToast({ title: 'Límite alcanzado', description: 'Has superado el límite de solicitudes. Intenta más tarde.', variant: 'error' })
    }
    return res
  } catch (e) {
    const name = (e as any)?.name ?? ''
    const message = String((e as any)?.message ?? '')
    const isAbort = name === 'AbortError' || /abort|aborted|cancel/i.test(message)
    if (!isAbort) {
      emitToast({ title: 'Error de red', description: 'No se pudo conectar con el servidor.', variant: 'error' })
    }
    throw e
  }
}
