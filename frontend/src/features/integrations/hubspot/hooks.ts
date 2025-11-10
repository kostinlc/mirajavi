import { useQuery } from '@tanstack/react-query'
import { getHubspotKpis, type HubspotKpis } from './api'
import { useSessionStore } from '../../../store/session'

export function useHubspotKpis() {
  const token = useSessionStore((s) => s.token)
  return useQuery<HubspotKpis, Error>({
    queryKey: ['integrations', 'hubspot', 'kpis'],
    queryFn: getHubspotKpis,
    staleTime: 60_000,
    enabled: !!token,
  })
}