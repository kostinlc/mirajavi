import { apiFetch } from '../../../lib/http'

export type GoogleIntegrationStatus = {
  connected: boolean
  account_email?: string
  account_name?: string
  scopes?: string[]
}

export async function getGoogleIntegrationStatus(): Promise<GoogleIntegrationStatus> {
  const res = await apiFetch('/integrations/google/status')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    // Si el backend aún no implementa el endpoint, tratamos como no conectado
    return { connected: false }
  }
  return res.json()
}