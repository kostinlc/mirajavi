import React, { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAiChat, useAiMetrics } from './hooks'
import type { ChatResponse } from './api'
import { useToast } from '../../components/ui/use-toast'
import { useGmailThreadsRecent } from '../signals/gmail/hooks'
import { useCalendarRange } from '../signals/calendar/hooks'
import { Send, History } from 'lucide-react'

type ChatMessage = {
  id: string
  prompt: string
  wantPremium: boolean
  response?: ChatResponse
  error?: string
}

export type ChatWidgetProps = {
  compact?: boolean
  initialWantPremium?: boolean
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ compact = false, initialWantPremium = false }) => {
  const ai = useAiChat()
  const metrics = useAiMetrics()
  const { toast } = useToast()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [wantPremium, setWantPremium] = useState(initialWantPremium)
  const [showHistory, setShowHistory] = useState(false)

  // Contexto opcional para prompts rápidos
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0, 23, 59, 59)
  const startISO = monthStart.toISOString()
  const endISO = monthEnd.toISOString()
  const gmail = useGmailThreadsRecent(1, 5)
  const calendar = useCalendarRange(startISO, endISO, 1, 400)

  const budgetExceeded = useMemo(() => {
    if (!metrics.data) return false
    const dayExceeded = metrics.data.company_spent_today_clp >= metrics.data.user_day_limit_clp
    const monthExceeded = metrics.data.company_spent_month_clp >= metrics.data.company_month_limit_clp
    return dayExceeded || monthExceeded
  }, [metrics.data])

  const sendPrompt = (promptText: string) => {
    const trimmed = promptText.trim()
    if (!trimmed) return
    const msg: ChatMessage = {
      id: `${Date.now()}`,
      prompt: trimmed,
      wantPremium,
    }
    setMessages((prev) => {
      const next = [...prev, msg]
      return next.slice(Math.max(0, next.length - 20))
    })
    ai.mutate(
      { prompt: trimmed, want_premium: wantPremium },
      {
        onSuccess: (res) => {
          setMessages((prev) => {
            const next = prev.map((m) => (m.id === msg.id ? { ...m, response: res } : m))
            return next.slice(Math.max(0, next.length - 20))
          })
        },
        onError: (err) => {
          const msgText = err instanceof Error ? err.message : 'Error del chat'
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, error: msgText } : m)))
        },
      }
    )
  }

  const onSend = () => {
    const trimmed = input.trim()
    if (!trimmed) return
    setInput('')
    sendPrompt(trimmed)
  }

  // Atajos: resumir correos y recomendar horarios
  const onQuickSummarizeEmails = () => {
    const items = gmail.data?.items ?? []
    if (!items.length) {
      toast({ title: 'Sin correos recientes', description: 'Conecta Gmail o revisa permisos.', variant: 'error' })
      return
    }
    const threads = items.slice(0, 5)
    const prompt = `Resume brevemente los siguientes correos recientes en viñetas (máx 8), destacando pendientes y personas clave. Devuelve también 2 sugerencias de acción:\n${threads.map((t, i) => `${i + 1}. Asunto: ${t.subject} · De: ${t.from ?? 'Desconocido'} · Fecha: ${t.last_message_at} · Snippet: ${t.snippet ?? ''}`).join('\n')}`
    sendPrompt(prompt)
  }

  const onQuickRecommendSchedule = () => {
    const evs = calendar.data?.items ?? []
    if (!evs.length) {
      toast({ title: 'Sin eventos en calendario', description: 'Conecta Calendar o cambia de mes.', variant: 'error' })
      return
    }
    const prompt = `Dado este JSON de eventos del mes visible (con fechas ISO y bloques ocupados), sugiere 3 ventanas de 60-90 minutos para reuniones de enfoque y 2 ventanas para reuniones con equipo, evitando traslapes y horario nocturno. Devuelve como lista breve con fecha y hora local.\nEventos:\n${JSON.stringify(evs, null, 2)}`
    sendPrompt(prompt)
  }

  return (
    <div className={(compact ? 'text-sm ' : '') + 'flex h-[60vh] flex-col rounded-lg border bg-white/80 dark:bg-gray-900/70 p-2 md:p-3'}>
      {!compact && (
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Chat IA</h2>
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto"
            onClick={() => setShowHistory(true)}
          >
            <History className="mr-1 size-3" /> Ver historial
          </Button>
        </div>
      )}

      {budgetExceeded ? (
        <div className={compact ? 'mb-2 rounded-md border border-yellow-300 bg-yellow-50 text-yellow-800 px-2 py-1 text-xs' : 'mb-3 rounded-md border border-yellow-300 bg-yellow-50 text-yellow-800 px-3 py-2 text-sm'}>
          Modo standard
        </div>
      ) : null}

      {/* Atajos de prompts */}
      <div className={compact ? 'mb-2 flex items-center gap-2' : 'mb-3 flex items-center gap-2'}>
        <Button size={compact ? 'sm' : undefined} variant="secondary" onClick={onQuickSummarizeEmails} disabled={ai.isPending || gmail.isLoading}>Resumir correos</Button>
        <Button size={compact ? 'sm' : undefined} variant="secondary" onClick={onQuickRecommendSchedule} disabled={ai.isPending || calendar.isLoading}>Recomendar horarios</Button>
      </div>

      {/* Lista de mensajes centrada */}
      <div className="flex-1 overflow-auto px-1">
        <div className={compact ? 'space-y-2 flex flex-col items-center' : 'space-y-3 flex flex-col items-center'}>
          {messages.map((m) => (
            <div key={m.id} className="w-full max-w-[85%] md:max-w-[70%] rounded-md border border-gray-200 dark:border-gray-800 p-2 bg-white dark:bg-gray-800">
              <div className="text-gray-700 dark:text-gray-300 mb-1">{m.prompt}</div>
              {m.response ? (
                <div>
                  <div className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap">{m.response.answer}</div>
                  <div className="mt-1 text-xs opacity-70">
                    Modo: {m.response.mode_used} · Costo: CLP {m.response.cost_estimate_clp}
                  </div>
                </div>
              ) : m.error ? (
                <div className="text-red-600 text-xs">{m.error}</div>
              ) : (
                <div className="text-xs opacity-60">Procesando…</div>
              )}
            </div>
          ))}
          {messages.length === 0 && (
            <div className="opacity-70 text-xs">Escribe tu consulta y presiona Enviar.</div>
          )}
        </div>
      </div>

      {/* Input abajo */}
      <div className={compact ? 'mt-2 flex items-center gap-2 border-t pt-2' : 'mt-3 flex items-center gap-2 border-t pt-3'}>
        <Input
          placeholder="Escribe tu mensaje"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              onSend()
            }
          }}
          aria-label="Mensaje"
          className={compact ? 'text-sm bg-white dark:bg-gray-800' : 'bg-white dark:bg-gray-800'}
        />
        {!compact && (
          <Button
            variant={wantPremium ? 'default' : 'secondary'}
            onClick={() => setWantPremium((v) => !v)}
            aria-pressed={wantPremium}
            aria-label="Premium toggle"
          >
            {wantPremium ? 'Premium: ON' : 'Premium: OFF'}
          </Button>
        )}
        <Button onClick={onSend} disabled={ai.isPending} size={compact ? 'sm' : undefined} aria-label="Enviar">
          <Send className="size-4" />
        </Button>
        <Button variant="secondary" size={compact ? 'sm' : undefined} onClick={() => setShowHistory(true)} aria-label="Historial">
          <History className="size-4" />
        </Button>
      </div>

      {/* Modal de historial */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-[90vw] max-w-xl rounded-lg border bg-white p-3 dark:bg-gray-900">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="size-4" />
                <span className="text-sm font-medium">Historial</span>
              </div>
              <button
                className="rounded-md border px-2 py-1 text-xs"
                onClick={() => setShowHistory(false)}
                aria-label="Cerrar"
                title="Cerrar"
              >
                ×
              </button>
            </div>
            <div className="max-h-[50vh] overflow-auto">
              <div className="space-y-2">
                {messages.length === 0 && (
                  <div className="text-xs text-gray-600 dark:text-gray-300">No hay mensajes aún.</div>
                )}
                {messages.map((m) => (
                  <div key={m.id} className="rounded-md border p-2 text-xs">
                    <div className="mb-1 text-[10px] uppercase tracking-wide opacity-70">
                      {m.response ? m.response.mode_used : m.error ? 'Error' : 'Enviado'}
                    </div>
                    <div className="whitespace-pre-wrap">{m.prompt}</div>
                    {m.response && (
                      <div className="mt-1 whitespace-pre-wrap text-gray-900 dark:text-gray-100">{m.response.answer}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}