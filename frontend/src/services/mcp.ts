// cliente genérico para MCP en TRAE o en tu server MCP
import { apiFetch } from '../lib/http'

const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined
const MCP_BASE = (import.meta.env.VITE_MCP_BASE as string | undefined) ?? (apiBase ? `${apiBase.replace(/\/$/, '')}/mcp` : '/mcp')
const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
// Evitar MCP remoto de Render cuando estamos en localhost (causa net::ERR_FAILED y CORS)
const avoidRemoteMcp = isLocalhost && !!apiBase && /onrender\.com/.test(apiBase) && !import.meta.env.VITE_MCP_BASE

async function mcpGet<T = unknown>(path: string): Promise<T> {
  const url = `${MCP_BASE}${path}`
  const t0 = performance.now()
  const res = await fetch(url, { method: "GET" })
  const t1 = performance.now()
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`MCP ${url} → ${res.status} ${res.statusText} · ${Math.round(t1 - t0)}ms · ${text}`)
  }
  return res.json() as Promise<T>
}

export const hubspotMcp = {
  summary: async () => {
    if (avoidRemoteMcp) {
      // Fallback: componer summary con endpoints del backend local
      const [countsRes, contactsRes] = await Promise.all([
        apiFetch('/hubspot/counts'),
        apiFetch('/hubspot/contacts?limit=10'),
      ])
      if (!countsRes || !contactsRes) throw new Error('Backend local no disponible')
      if (!countsRes.ok) {
        const text = await countsRes.text().catch(() => '')
        throw new Error(text || `Backend /hubspot/counts → ${countsRes.status}`)
      }
      if (!contactsRes.ok) {
        const text = await contactsRes.text().catch(() => '')
        throw new Error(text || `Backend /hubspot/contacts → ${contactsRes.status}`)
      }
      const counts = await countsRes.json()
      const contactsJson = await contactsRes.json()
      const contacts = Array.isArray(contactsJson?.results) ? contactsJson.results : []
      return { counts, contacts_recent: contacts }
    }
    return mcpGet("/hubspot.dashboard_summary")
  },
  health: async () => {
    if (avoidRemoteMcp) {
      const res = await apiFetch('/hubspot/health')
      if (!res) throw new Error('Backend local no disponible')
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(text || `Backend /hubspot/health → ${res.status}`)
      }
      return res.json()
    }
    return mcpGet("/hubspot.health")
  },
  deals7d: async () => {
    if (avoidRemoteMcp) {
      // Sin equivalente directo en backend; devolver lista vacía
      return []
    }
    return mcpGet("/hubspot.deals_recent?days=7")
  },
}