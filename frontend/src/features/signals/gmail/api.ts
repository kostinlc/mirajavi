import { apiFetch } from '../../../lib/http'

export type GmailThread = {
  id: string
  subject: string
  last_message_at: string
  from?: string
  snippet?: string
}

export type Paginated<T> = {
  page: number
  page_size: number
  total: number
  items: T[]
}

export async function getGmailThreadsRecent(page = 1, page_size = 20): Promise<Paginated<GmailThread>> {
  const res = await apiFetch(`/signals/gmail/threads/recent?page=${page}&page_size=${page_size}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener hilos recientes')
  }
  return res.json()
}