import { apiFetch } from '../../lib/http'

export type AiMetrics = {
  user_day_limit_clp: number
  company_month_limit_clp: number
  company_spent_today_clp: number
  company_spent_month_clp: number
}

export async function getAiMetrics(): Promise<AiMetrics> {
  const res = await apiFetch('/ai/metrics')
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener métricas de IA')
  }
  return res.json()
}

// --- Chat ---
export type ChatBody = {
  prompt: string
  want_premium?: boolean
  tools?: string[] | null
}

export type ChatResponse = {
  answer: string
  mode_used: 'standard' | 'premium'
  tools_used: string[]
  cost_estimate_clp: number
  cached: boolean
  explanation: string
}

export async function postChat(body: ChatBody): Promise<ChatResponse> {
  const res = await apiFetch('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener respuesta del chat')
  }
  return res.json()
}