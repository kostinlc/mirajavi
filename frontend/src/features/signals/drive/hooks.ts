import { useQuery } from '@tanstack/react-query'
import { getDriveRecent, type Paginated, type DriveFile } from './api'
import { queryKeys } from '../../../lib/queryKeys'

export function useDriveRecent(page: number, pageSize: number) {
  return useQuery<Paginated<DriveFile>, Error>({
    queryKey: [...queryKeys.signals.drive.recent, page, pageSize],
    queryFn: () => getDriveRecent(page, pageSize),
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
  })
}