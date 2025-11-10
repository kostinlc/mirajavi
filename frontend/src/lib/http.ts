import { useSessionStore } from '../store/session'
import { emitToast } from './toastBus'

// Base URL con detección de entorno local para evitar fallas de red hacia Render durante preview/dev
const envBase = import.meta.env.VITE_API_BASE_URL as string | undefined
const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
const defaultProdBase = 'https://mindlytics-prod.onrender.com'
const localBase = 'http://localhost:8000'
// Si estamos en localhost y la env apunta a Render, preferir backend local.
const baseUrl = envBase ? (isLocalhost && /onrender\.com/.test(envBase) ? localBase : envBase) : (isLocalhost ? localBase : defaultProdBase)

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
