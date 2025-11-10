import React from 'react'
import { hubspotMcp } from '../services/mcp'
import { apiFetch } from '../lib/http'

export const HubspotCard: React.FC = () => {
  const [counts, setCounts] = React.useState<{ contacts: number; deals: number; tickets: number } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let aborted = false
    setLoading(true)
    const setSafeCounts = (c: any) => {
      const v = typeof c === 'object' && c && typeof c.contacts === 'number' ? c : null
      setCounts(v)
      return v
    }

    const fetchMcp = async () => {
      try {
        const data: any = await hubspotMcp.summary()
        if (!aborted) setSafeCounts(data?.counts)
      } catch (e: any) {
        // Fallback al backend si MCP falla
        try {
          const res = await apiFetch('/hubspot/counts')
          if (!res) throw new Error('Sin respuesta del backend')
          if (!res.ok) {
            const text = await res.text().catch(() => '')
            throw new Error(text || `Backend /hubspot/counts → ${res.status}`)
          }
          const json = await res.json()
          if (!aborted) setSafeCounts(json)
        } catch (e2: any) {
          if (!aborted) setError(String(e2?.message ?? e2))
        }
      } finally {
        if (!aborted) setLoading(false)
      }
    }

    fetchMcp()
    return () => {
      aborted = true
    }
  }, [])

  return (
    <div className="rounded-lg border p-4">
      <div className="font-semibold mb-2">HubSpot</div>
      {loading ? (
        <div className="text-sm opacity-80">Cargando…</div>
      ) : error ? (
        <div className="text-sm text-red-600">Error: {error}</div>
      ) : counts ? (
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs opacity-70">Contactos</div>
            <div className="text-2xl font-bold">{counts.contacts}</div>
          </div>
          <div>
            <div className="text-xs opacity-70">Deals</div>
            <div className="text-2xl font-bold">{counts.deals}</div>
          </div>
          <div>
            <div className="text-xs opacity-70">Tickets</div>
            <div className="text-2xl font-bold">{counts.tickets}</div>
          </div>
        </div>
      ) : (
        <div className="text-sm opacity-80">Sin datos</div>
      )}
    </div>
  )
}