import { apiFetch } from '../../lib/http'

// General settings
export type GeneralSettings = {
  company_name: string
  timezone: string
  locale: 'es-CL' | 'en-US' | 'pt-BR'
  date_format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'
  theme: 'auto' | 'light' | 'dark'
}

export async function getGeneralSettings(): Promise<GeneralSettings> {
  const res = await apiFetch('/settings/general')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener configuración general')
  }
  return res.json()
}

export async function updateGeneralSettings(data: GeneralSettings): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/general', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar configuración general')
  }
  return res.json()
}

// Integrations (Google and CRM)
export type GoogleStatus = {
  connected: boolean
  account_email?: string
  scopes?: string[]
}

export async function getGoogleStatus(): Promise<GoogleStatus> {
  const res = await apiFetch('/integrations/google/status')
  if (!res) throw new Error('Unauthorized')
  // Si backend no implementa, tratamos como no conectado
  if (!res.ok) return { connected: false }
  return res.json()
}

export async function connectGoogle(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/integrations/google/connect', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo conectar Google')
  }
  return res.json()
}

export async function disconnectGoogle(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/integrations/google/disconnect', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo desconectar Google')
  }
  return res.json()
}

export type CrmSettings = {
  hubspot_private_app_token?: string // write-only
}

export async function getCrmSettings(): Promise<CrmSettings> {
  const res = await apiFetch('/settings/crm')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener configuración CRM')
  }
  return res.json()
}

export async function updateCrmSettings(data: CrmSettings): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/crm', { method: 'PUT', body: JSON.stringify(data) })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar configuración CRM')
  }
  return res.json()
}

// AI settings and limits
export type AiSettings = {
  ai_default_mode: 'standard' | 'premium'
  ai_max_cost_per_user_day_clp: number
  ai_max_cost_per_company_month_clp: number
  ai_cache_enabled: boolean
  ai_safety_level: 'low' | 'medium' | 'high'
}

export async function getAiSettings(): Promise<AiSettings> {
  const res = await apiFetch('/settings/ai')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener configuración de IA')
  }
  return res.json()
}

export async function updateAiSettings(data: AiSettings): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/ai', { method: 'PUT', body: JSON.stringify(data) })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar configuración de IA')
  }
  return res.json()
}

export type Budgets = {
  company_month_spent_clp: number
  company_month_limit_clp: number
  user_day_spent_clp: number
  user_day_limit_clp: number
}

export async function getBudgets(): Promise<Budgets> {
  const res = await apiFetch('/limits/budgets')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener límites de presupuesto')
  }
  return res.json()
}

// Notifications
export type NotificationsSettings = {
  email_enabled: boolean
  in_app_enabled: boolean
  digest_frequency: 'daily' | 'weekly'
  signals_updates: boolean
  crm_sync_status: boolean
  ai_budget_threshold: boolean
}

export async function getNotificationsSettings(): Promise<NotificationsSettings> {
  const res = await apiFetch('/settings/notifications')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener notificaciones')
  }
  return res.json()
}

export async function updateNotificationsSettings(data: NotificationsSettings): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/notifications', { method: 'PUT', body: JSON.stringify(data) })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar notificaciones')
  }
  return res.json()
}

// Security
export type SecuritySettings = {
  email_password_enabled: boolean
  google_oauth_enabled: boolean
  allowed_origins?: string[] // read-only
  active_sessions_count?: number // read-only
}

export async function getSecuritySettings(): Promise<SecuritySettings> {
  const res = await apiFetch('/settings/security')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener seguridad')
  }
  return res.json()
}

export async function updateSecuritySettings(data: SecuritySettings): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/security', { method: 'PUT', body: JSON.stringify(data) })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo guardar seguridad')
  }
  return res.json()
}

// Privacy
export async function requestDataExport(): Promise<{ status: 'requested' }> {
  const res = await apiFetch('/settings/privacy/export', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo solicitar exportación de datos')
  }
  return res.json()
}

export async function deleteOrganization(): Promise<{ ok: boolean }> {
  const res = await apiFetch('/settings/privacy/delete_org', { method: 'POST' })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo eliminar la organización')
  }
  return res.json()
}