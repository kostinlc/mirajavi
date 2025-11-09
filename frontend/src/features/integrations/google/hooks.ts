import { useQuery } from '@tanstack/react-query'
import { getGoogleIntegrationStatus, type GoogleIntegrationStatus } from './api'
import { queryKeys } from '../../../lib/queryKeys'

export function useGoogleIntegrationStatus() {
  return useQuery<GoogleIntegrationStatus, Error>({
    queryKey: [...queryKeys.integrations.google.status],
    queryFn: getGoogleIntegrationStatus,
    staleTime: 1000 * 60,
  })
}