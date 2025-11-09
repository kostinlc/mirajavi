import { apiFetch } from '../../../lib/http'

export type HubspotKpis = {
  new_contacts_month: number
  deals_open: number
  deals_won_month: number
  revenue_closed_won_month_clp: number
  tickets_open: number
  email_open_rate_month: number // 0..1
}

export async function getHubspotKpis(): Promise<HubspotKpis> {
  const res = await apiFetch('/integrations/hubspot/kpis')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    // Si el backend aún no implementa el endpoint, devolvemos valores 0 para mostrar la UI
    return {
      new_contacts_month: 0,
      deals_open: 0,
      deals_won_month: 0,
      revenue_closed_won_month_clp: 0,
      tickets_open: 0,
      email_open_rate_month: 0,
    }
  }
  return res.json()
}