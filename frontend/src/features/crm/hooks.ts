import { useQuery } from '@tanstack/react-query'
import { getCrmProject, getCrmTasks, type CRMProject, type CRMTask, type Paginated } from './api'

export function useCrmProject(externalId: string, page: number = 1, pageSize: number = 20) {
  return useQuery<Paginated<CRMProject>, Error>({
    queryKey: ['crm', 'project', externalId, page, pageSize],
    queryFn: () => getCrmProject(externalId, page, pageSize),
    enabled: !!externalId,
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
  })
}

export function useCrmTasks(projectExternalId: string, page: number = 1, pageSize: number = 20) {
  return useQuery<Paginated<CRMTask>, Error>({
    queryKey: ['crm', 'tasks', projectExternalId, page, pageSize],
    queryFn: () => getCrmTasks(projectExternalId, page, pageSize),
    enabled: !!projectExternalId,
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
  })
}