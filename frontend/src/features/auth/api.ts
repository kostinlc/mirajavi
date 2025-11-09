import { apiFetch } from '../../lib/http'

export type SignInInput = {
  email: string
  password: string
  company_id?: string
}

export type SignUpInput = {
  email: string
  password: string
  full_name: string
  company_name: string
}

export type AuthTokenResponse = {
  access_token: string
}

export type MeResponse = {
  id: string
  email: string
  name?: string
  full_name?: string
  company_id?: string
  role?: string
  picture_url?: string
}

export async function signIn(data: SignInInput): Promise<AuthTokenResponse> {
  const res = await apiFetch('/auth/sign-in', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'Credenciales inválidas')
  }
  return res.json()
}

export async function signUp(data: SignUpInput): Promise<AuthTokenResponse> {
  const res = await apiFetch('/auth/sign-up', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'Error al registrar')
  }
  return res.json()
}

export async function getMe(): Promise<MeResponse> {
  const res = await apiFetch('/auth/me')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener el usuario')
  }
  return res.json()
}

export async function signOut(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/auth/sign-out', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo cerrar sesión')
  }
  return res.json()
}