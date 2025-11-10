import { useQuery } from '@tanstack/react-query'
import { getGoogleIntegrationStatus, type GoogleIntegrationStatus } from './api'
import { queryKeys } from '../../../lib/queryKeys'
import { useSessionStore } from '../../../store/session'

export function useGoogleIntegrationStatus() {
  const token = useSessionStore((s) => s.token)
  return useQuery<GoogleIntegrationStatus, Error>({
    queryKey: [...queryKeys.integrations.google.status],
    queryFn: getGoogleIntegrationStatus,
    staleTime: 1000 * 60,
    enabled: !!token,
  })
}