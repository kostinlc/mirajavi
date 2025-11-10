import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCalendarToday, getCalendarRange, createCalendarEvent, type Paginated, type CalendarEvent } from './api'
import { queryKeys } from '../../../lib/queryKeys'
import { useSessionStore } from '../../../store/session'

export function useCalendarToday(page: number = 1, pageSize: number = 5) {
  const token = useSessionStore((s) => s.token)
  return useQuery<Paginated<CalendarEvent>, Error>({
    queryKey: [...queryKeys.signals.calendar.today, page, pageSize],
    queryFn: () => getCalendarToday(page, pageSize),
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
    enabled: !!token,
  })
}

export function useCalendarRange(startISO: string, endISO: string, page: number = 1, pageSize: number = 200) {
  const token = useSessionStore((s) => s.token)
  return useQuery<Paginated<CalendarEvent>, Error>({
    queryKey: [...queryKeys.signals.calendar.range, startISO, endISO, page, pageSize],
    queryFn: () => getCalendarRange(startISO, endISO, page, pageSize),
    staleTime: 60_000,
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
    enabled: !!token,
  })
}

export function useCreateCalendarEvent() {
  const qc = useQueryClient()
  return useMutation<{ id: string; title: string; start_at: string; end_at: string }, Error, { title: string; start_at: string; end_at: string; color_id?: string }>(
    {
      mutationFn: ({ title, start_at, end_at, color_id }) => createCalendarEvent(title, start_at, end_at, color_id),
      onSuccess: () => {
        // Invalida consultas de calendar para que el nuevo evento aparezca en próximos fetch
        qc.invalidateQueries({ queryKey: queryKeys.signals.calendar.today })
        qc.invalidateQueries({ queryKey: queryKeys.signals.calendar.range })
      },
    },
  )
}