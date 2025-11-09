import { apiFetch } from '../../lib/http'

export type CRMProject = {
  external_id: string
  name: string
  status: string
}

export type CRMTask = {
  id: string
  project_external_id: string
  title: string
  state: string
}

export type Paginated<T> = {
  page: number
  page_size: number
  total: number
  items: T[]
}

export async function getCrmProject(
  external_id: string,
  page: number = 1,
  page_size: number = 20
): Promise<Paginated<CRMProject>> {
  const res = await apiFetch(`/crm/projects/${external_id}?page=${page}&page_size=${page_size}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    return { page, page_size, total: 0, items: [] }
  }
  return res.json()
}

export async function getCrmTasks(
  project_external_id: string,
  page: number = 1,
  page_size: number = 20
): Promise<Paginated<CRMTask>> {
  const res = await apiFetch(`/crm/tasks?project=${project_external_id}&page=${page}&page_size=${page_size}`)
  if (!res) throw new Error('Unauthorized')
  if (!res.ok) {
    return { page, page_size, total: 0, items: [] }
  }
  return res.json()
}