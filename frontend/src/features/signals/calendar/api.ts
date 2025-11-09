import { apiFetch } from '../../../lib/http'

export type CalendarEvent = {
  id: string
  title: string
  start_at: string
  end_at: string
  join_url?: string
}

export type Paginated<T> = {
  page: number
  page_size: number
  total: number
  items: T[]
}

export async function getCalendarToday(page = 1, page_size = 5): Promise<Paginated<CalendarEvent>> {
  const res = await apiFetch(`/signals/calendar/today?page=${page}&page_size=${page_size}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    // Si no hay integración Google activa, devolvemos lista vacía
    return { page, page_size, total: 0, items: [] }
  }
  return res.json()
}

// Consulta por rango de fechas (ISO strings). Si el backend aún no soporta el endpoint, retorna vacío.
export async function getCalendarRange(
  startISO: string,
  endISO: string,
  page = 1,
  page_size = 200,
): Promise<Paginated<CalendarEvent>> {
  const params = new URLSearchParams({ start: startISO, end: endISO, page: String(page), page_size: String(page_size) })
  const res = await apiFetch(`/signals/calendar/range?${params.toString()}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    return { page, page_size, total: 0, items: [] }
  }
  return res.json()
}

// Crea un evento en Google Calendar (requiere permisos de escritura)
export async function createCalendarEvent(
  title: string,
  startISO: string,
  endISO: string,
  colorId?: string,
): Promise<CalendarEvent> {
  const res = await apiFetch(`/signals/calendar/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, start_at: startISO, end_at: endISO, color_id: colorId }),
  })
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const msg = await res.text()
    throw new Error(msg || 'Failed to create event')
  }
  return res.json()
}