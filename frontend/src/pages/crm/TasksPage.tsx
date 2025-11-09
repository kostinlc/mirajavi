import React, { useEffect, useMemo, useState } from 'react'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useCrmTasks } from '../../features/crm/hooks'

export const TasksPage: React.FC = () => {
  const [externalId, setExternalId] = useState('proj-123')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [stateFilter, setStateFilter] = useState<string>('')
  const query = useCrmTasks(externalId, page, pageSize)

  useEffect(() => {
    setPage(1)
  }, [externalId, pageSize, stateFilter])

  const states = useMemo(() => {
    const items = query.data?.items ?? []
    return Array.from(new Set(items.map((t) => t.state))).sort()
  }, [query.data])

  const filtered = useMemo(() => {
    const items = query.data?.items ?? []
    if (!stateFilter) return items
    return items.filter((t) => t.state === stateFilter)
  }, [query.data, stateFilter])

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-semibold">CRM / Tasks</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
        <div className="md:col-span-2">
          <label className="block text-sm mb-1">Project external ID</label>
          <Input value={externalId} onChange={(e) => setExternalId(e.target.value)} placeholder="proj-123" />
        </div>
        <div>
          <label className="block text-sm mb-1">Estado</label>
          <select
            className="w-full rounded-md border border-gray-200 dark:border-gray-800 bg-transparent px-2 py-2 text-sm"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
          >
            <option value="">Todos</option>
            {states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Page size</label>
          <Input
            type="number"
            min={1}
            max={50}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value) || 10)}
          />
        </div>
      </div>

      {/* Estados */}
      {query.isLoading && <div className="text-sm">Cargando tareas…</div>}
      {query.isError && <div className="text-sm text-red-600">Error al cargar: {query.error?.message}</div>}
      {!query.isLoading && !query.isError && query.data && query.data.total === 0 && (
        <div className="text-sm opacity-80">No hay tareas para el proyecto.</div>
      )}

      {/* Lista de tareas */}
      <div className="space-y-2">
        {filtered.map((t) => (
          <div key={t.id} className="rounded-md border border-gray-200 dark:border-gray-800 p-3">
            <div className="text-sm font-medium">{t.title}</div>
            <div className="text-xs opacity-70">ID: <span className="font-mono">{t.id}</span></div>
            <div className="text-xs">Estado: {t.state}</div>
          </div>
        ))}
      </div>

      {/* Paginación */}
      {query.data && query.data.total > 0 && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || query.isFetching}
          >
            Anterior
          </Button>
          <div className="text-sm">Página {page} / {Math.max(1, Math.ceil((query.data.total || 0) / pageSize))}</div>
          <Button
            variant="secondary"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= Math.ceil((query.data.total || 0) / pageSize) || query.isFetching}
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}
