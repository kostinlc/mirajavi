import { apiFetch } from '../../../lib/http'

export type DriveFile = {
  id: string
  name: string
  updated_at: string
  type?: string
  owner?: string
}

export type Paginated<T> = {
  page: number
  page_size: number
  total: number
  items: T[]
}

export async function getDriveRecent(page = 1, page_size = 20): Promise<Paginated<DriveFile>> {
  const res = await apiFetch(`/signals/drive/recent?page=${page}&page_size=${page_size}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'No se pudo obtener archivos recientes')
  }
  return res.json()
}