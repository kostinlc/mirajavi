import React, { useEffect, useMemo, useState } from 'react'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/use-toast'
import { useGmailThreadsRecent } from '../../features/signals/gmail/hooks'
import type { GmailThread, Paginated } from '../../features/signals/gmail/api'

export const GmailPage: React.FC = () => {
  const { toast } = useToast()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [q, setQ] = useState('')
  const threads = useGmailThreadsRecent(page, pageSize)

  useEffect(() => {
    if (threads.error) {
      const msg = threads.error instanceof Error ? threads.error.message : 'Error al cargar threads'
      toast({ title: 'Error de Gmail', description: msg, variant: 'error' })
    }
  }, [threads.error, toast])

  const list: GmailThread[] = useMemo(() => {
    const base: GmailThread[] = (threads.data as Paginated<GmailThread> | undefined)?.items ?? []
    let items = base
    if (q) {
      const qq = q.toLowerCase()
      items = items.filter((it: GmailThread) =>
        (it.subject ?? '').toLowerCase().includes(qq) ||
        (it.from ?? '').toLowerCase().includes(qq) ||
        (it.snippet ?? '').toLowerCase().includes(qq)
      )
    }
    return items
  }, [threads.data, q])

  const total: number = useMemo(() => {
    return (threads.data as Paginated<GmailThread> | undefined)?.total ?? 0
  }, [threads.data])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Gmail — Threads recientes</h1>

      <div className="flex items-center gap-2 mb-3">
        <Input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar threads" />
      </div>

      {threads.isLoading ? (
        <div className="space-y-2">
          <div className="animate-pulse h-4 bg-red-200/60 dark:bg-red-800/40 rounded" />
          <div className="animate-pulse h-4 bg-red-200/60 dark:bg-red-800/40 rounded" />
          <div className="animate-pulse h-4 bg-red-200/60 dark:bg-red-800/40 rounded" />
        </div>
      ) : threads.isError ? (
        <div className="text-sm opacity-80">No se pudieron cargar los threads. <Button size="sm" variant="secondary" onClick={() => threads.refetch()}>Reintentar</Button></div>
      ) : list.length ? (
        <ul className="text-sm space-y-2">
          {list.map((t: GmailThread) => (
            <li key={t.id} className="border-b border-gray-200 dark:border-gray-800 pb-2">
              <div className="font-medium">{t.subject ?? '(sin asunto)'}</div>
              <div className="text-xs opacity-80">De: {t.from ?? '—'}</div>
              <div className="text-xs opacity-80">{t.snippet ?? ''}</div>
              <div className="text-xs opacity-70">Actualizado: {new Date(t.last_message_at).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-sm opacity-80">No hay resultados.</div>
      )}

      {/* Paginación */}
      <div className="mt-4 flex items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Anterior</Button>
        <span className="text-xs">Página {page}</span>
        <Button size="sm" variant="secondary" onClick={() => setPage((p) => p + 1)} disabled={page * pageSize >= total}>Siguiente</Button>
        <label className="text-xs">Tamaño:
          <select className="ml-2 border rounded px-1 py-0.5 text-xs" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Tamaño de página">
            {[10, 20, 30, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
      </div>
    </div>
  )
}
