import React from 'react'
import { hubspotMcp } from '../services/mcp'
import { apiFetch } from '../lib/http'

interface ContactRow {
  id?: string
  properties?: {
    email?: string
    firstname?: string
    lastname?: string
    createdate?: string
  }
}

import { Input } from './ui/Input'
import { Button } from './ui/Button'
import { ChevronDown, ChevronUp } from 'lucide-react'

export const CRMWindow: React.FC = () => {
  const [q, setQ] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [rows, setRows] = React.useState<ContactRow[]>([])
  const [error, setError] = React.useState<string | null>(null)
  const [fallback, setFallback] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)

  const doSearch = React.useCallback(() => {
    let aborted = false
    setLoading(true)
    setError(null)
    setFallback(false)
    // Primer intento: MCP summary para últimos contactos
    hubspotMcp.summary()
      .then((data: any) => {
        if (!aborted) {
          const list = Array.isArray(data?.contacts_recent) ? data.contacts_recent : []
          if (list.length > 0) {
            setRows(list)
            setFallback(false)
          } else {
            // Si no hay lista en MCP, fallback al backend
            throw new Error('MCP sin contactos recientes, usar backend')
          }
        }
      })
      .catch(async (e: any) => {
        // Fallback al backend /hubspot/contacts?q=
        try {
          const res = await apiFetch(`/hubspot/contacts?q=${encodeURIComponent(q)}`)
          if (!res) throw new Error('Sin respuesta del backend')
          const json = await res.json()
          const items = Array.isArray(json?.results) ? json.results : []
          if (!aborted) {
            setRows(items)
            setFallback(!!q && items.length === 0) // marcar fallback si búsqueda no trae resultados
          }
        } catch (e2: any) {
          if (!aborted) setError(String(e2?.message ?? e2))
        }
      })
      .finally(() => !aborted && setLoading(false))
    return () => {
      aborted = true
    }
  }, [q])

  React.useEffect(() => {
    // cargar inicial
    doSearch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="rounded-xl border border-nordic bg-white dark:bg-gray-900 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="font-semibold text-sm">Mini-CRM (HubSpot)</div>
          <div className="text-[11px] opacity-70">{rows.length > 0 ? `${rows.length} registros` : 'Sin registros'}</div>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por email"
            aria-label="Buscar por email"
            className="h-8 text-xs"
          />
          <Button onClick={doSearch} className="h-8 px-3 text-xs">Buscar</Button>
        </div>
      </div>

      {loading ? (
        <div className="text-xs opacity-80">Cargando…</div>
      ) : error ? (
        <div className="text-xs text-red-600">Error: {error}</div>
      ) : rows.length === 0 ? (
        <div className="text-xs opacity-80">Sin resultados</div>
      ) : (
        <>
          {fallback && (
            <div className="mb-3 flex items-center rounded-md bg-magicmint/20 border border-magicmint/50 p-2 text-richblack text-xs">
              <span>⚠ Mostrando últimos contactos (fallback aplicado por error de búsqueda 400)</span>
              {fallback && q && (
                <Button
                  onClick={doSearch}
                  className="ml-2 h-7 px-2 text-xs"
                  variant="secondary"
                >
                  Reintentar búsqueda
                </Button>
              )}
            </div>
          )}
          <div className="overflow-x-auto rounded-md border border-nordic">
            <table className="w-full text-xs">
              <thead className="bg-columbia/30 dark:bg-richblack/30">
                <tr className="text-left">
                  <th className="py-2 px-2 font-medium">email</th>
                  <th className="py-2 px-2 font-medium">firstname</th>
                  <th className="py-2 px-2 font-medium">lastname</th>
                  <th className="py-2 px-2 font-medium">createdate</th>
                </tr>
              </thead>
              <tbody>
                {(expanded ? rows : rows.slice(0, 3)).map((r, idx) => {
                  const p = r.properties || {}
                  const created = p.createdate ? new Date(p.createdate).toLocaleString() : ''
                  return (
                    <tr key={r.id ?? idx} className="odd:bg-white even:bg-columbia/10 dark:odd:bg-gray-900 dark:even:bg-richblack/20 border-t border-nordic">
                      <td className="py-2 px-2">{p.email ?? ''}</td>
                      <td className="py-2 px-2">{p.firstname ?? ''}</td>
                      <td className="py-2 px-2">{p.lastname ?? ''}</td>
                      <td className="py-2 px-2">{created}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {rows.length > 3 && (
            <div className="mt-2 flex items-center justify-center">
              <Button
                variant="secondary"
                className="h-7 px-2 text-xs inline-flex items-center gap-1"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
              >
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {expanded ? 'Mostrar menos' : 'Mostrar más'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}