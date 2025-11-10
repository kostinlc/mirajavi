import React, { useEffect, useState } from 'react'
import { hubspotMcp } from '../services/mcp'

export default function DevHubspot() {
  const [raw, setRaw] = useState<any>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    (async () => {
      try {
        setRaw(await hubspotMcp.summary())
      } catch (e: any) {
        setErr(e?.message ?? 'Error desconocido al consultar MCP')
      }
    })()
  }, [])
  return <pre style={{ whiteSpace: 'pre-wrap' }}>{err ?? JSON.stringify(raw, null, 2)}</pre>
}