import { apiFetch } from '../../lib/http'

// Profile
export type MyProfile = {
  id: string
  email: string
  full_name?: string
  name?: string
  role?: string
  company_name?: string
  picture_url?: string
}

export type UpdateMeInput = {
  full_name?: string
  picture_url?: string
}

export async function updateMe(data: UpdateMeInput): Promise<{ ok: boolean }> {
  const res = await apiFetch('/users/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo actualizar el perfil')
  }
  return res.json()
}

// Preferences
export type MyPreferences = {
  theme: 'auto' | 'light' | 'dark'
  language: 'es-CL' | 'en-US'
  time_format: '24h' | '12h'
  notifications_in_app: boolean
  digest_frequency: 'daily' | 'weekly'
}

export async function getMyPreferences(): Promise<MyPreferences> {
  const res = await apiFetch('/users/me/preferences')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener preferencias')
  }
  return res.json()
}

export async function updateMyPreferences(prefs: MyPreferences): Promise<{ ok: boolean }> {
  const res = await apiFetch('/users/me/preferences', {
    method: 'PUT',
    body: JSON.stringify(prefs),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar preferencias')
  }
  return res.json()
}

// Sessions
export type MySession = {
  id: string
  device?: string
  ip?: string
  last_seen?: string
  current?: boolean
}

export async function getSessions(): Promise<MySession[]> {
  const res = await apiFetch('/auth/sessions')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener sesiones')
  }
  return res.json()
}

export async function revokeOtherSessions(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/auth/sessions/revoke-other', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo cerrar otras sesiones')
  }
  return res.json()
}

// Security
export type ChangePasswordInput = {
  current_password: string
  new_password: string
}

export async function changePassword(data: ChangePasswordInput): Promise<{ ok: boolean }> {
  const res = await apiFetch('/auth/password/change', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo cambiar la contraseña')
  }
  return res.json()
}

export async function disconnectGoogleAccount(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/integrations/google/disconnect', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo desconectar Google')
  }
  return res.json()
}

export async function logout(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/auth/logout', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo cerrar sesión')
  }
  return res.json()
}

export async function deleteMyAccount(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/users/me/delete', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo eliminar la cuenta')
  }
  return res.json()
}