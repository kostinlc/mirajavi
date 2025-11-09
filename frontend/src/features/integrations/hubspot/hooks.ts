import { useQuery } from '@tanstack/react-query'
import { getHubspotKpis, type HubspotKpis } from './api'

export function useHubspotKpis() {
  return useQuery<HubspotKpis, Error>({
    queryKey: ['integrations', 'hubspot', 'kpis'],
    queryFn: getHubspotKpis,
    staleTime: 60_000,
  })
}