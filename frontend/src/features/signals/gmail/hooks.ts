import { useQuery } from '@tanstack/react-query'
import { getGmailThreadsRecent, type Paginated, type GmailThread } from './api'
import { queryKeys } from '../../../lib/queryKeys'
import { useSessionStore } from '../../../store/session'

export function useGmailThreadsRecent(page: number, pageSize: number) {
  const token = useSessionStore((s) => s.token)
  return useQuery<Paginated<GmailThread>, Error>({
    queryKey: [...queryKeys.signals.gmail.threads.recent, page, pageSize],
    queryFn: () => getGmailThreadsRecent(page, pageSize),
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
    enabled: !!token,
  })
}