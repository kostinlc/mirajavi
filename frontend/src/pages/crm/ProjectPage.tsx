import React, { useEffect, useMemo, useState } from 'react'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useCrmProject } from '../../features/crm/hooks'

export const ProjectPage: React.FC = () => {
  const [externalId, setExternalId] = useState('proj-123')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const query = useCrmProject(externalId, page, pageSize)

  useEffect(() => {
    setPage(1)
  }, [externalId, pageSize])

  const project = useMemo(() => query.data?.items?.[0], [query.data])

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-semibold">CRM / Project</h1>

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label className="block text-sm mb-1">External ID</label>
          <Input value={externalId} onChange={(e) => setExternalId(e.target.value)} placeholder="proj-123" />
        </div>
        <div>
          <label className="block text-sm mb-1">Page size</label>
          <Input
            type="number"
            min={1}
            max={50}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value) || 20)}
          />
        </div>
        <Button onClick={() => query.refetch()} disabled={!externalId || query.isFetching}>
          {query.isFetching ? 'Cargando…' : 'Buscar'}
        </Button>
      </div>

      {/* Estados */}
      {query.isLoading && <div className="text-sm">Cargando proyecto…</div>}
      {query.isError && <div className="text-sm text-red-600">Error al cargar: {query.error?.message}</div>}
      {!query.isLoading && !query.isError && query.data && query.data.total === 0 && (
        <div className="text-sm opacity-80">Sin datos para el ID especificado.</div>
      )}

      {/* Metadatos del proyecto */}
      {project && (
        <div className="rounded-md border border-gray-200 dark:border-gray-800 p-3">
          <div className="text-sm">External ID: <span className="font-mono">{project.external_id}</span></div>
          <div className="text-sm">Nombre: {project.name}</div>
          <div className="text-sm">Estado: {project.status}</div>
        </div>
      )}

      {/* Paginación (uniforme, aunque aquí total suele ser 1) */}
      {query.data && query.data.total > 0 && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || query.isFetching}
          >
            Anterior
          </Button>
          <div className="text-sm">Página {page} / {Math.max(1, Math.ceil(query.data.total / pageSize))}</div>
          <Button
            variant="secondary"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= Math.ceil(query.data.total / pageSize) || query.isFetching}
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}
