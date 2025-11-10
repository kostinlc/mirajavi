import { useMutation, useQuery } from '@tanstack/react-query'
import { getAiMetrics, postChat, type AiMetrics, type ChatBody, type ChatResponse } from './api'
import { queryKeys } from '../../lib/queryKeys'
import { useToast } from '../../components/ui/use-toast'
import { useSessionStore } from '../../store/session'

export function useAiMetrics() {
  const token = useSessionStore((s) => s.token)
  return useQuery<AiMetrics, Error>({
    queryKey: queryKeys.ai.metrics,
    queryFn: getAiMetrics,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useAiChat() {
  const { toast } = useToast()
  return useMutation<ChatResponse, Error, ChatBody>({
    mutationFn: (body: ChatBody) => postChat(body),
    retry: (failureCount, error) => failureCount < 2,
    retryDelay: (attempt) => Math.min(2000, attempt * 600),
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error del chat'
      toast({ title: 'Error en Chat IA', description: msg, variant: 'error' })
    },
  })
}