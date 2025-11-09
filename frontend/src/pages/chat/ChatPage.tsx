import React, { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { ChatWidget } from '../../features/ai/ChatWidget'

function useQueryParam(name: string) {
  const { search } = useLocation()
  return useMemo(() => new URLSearchParams(search).get(name) ?? '', [search, name])
}

export const ChatPage: React.FC = () => {
  const projectId = useQueryParam('project_id')
  const premiumParam = useQueryParam('premium')
  const wantPremiumDefault = premiumParam === '1' || premiumParam === 'true'

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-3">Chat IA</h1>
      <div className="text-xs opacity-70 mb-3">
        Nota: si el mensaje es muy operativo/estructurado, se fuerza modo standard automáticamente.
      </div>
      {/* Remontar el widget al cambiar de proyecto para limpiar historial */}
      <div className="rounded-lg border bg-white dark:bg-gray-900 p-2">
        <ChatWidget key={projectId || 'default'} compact initialWantPremium={wantPremiumDefault} />
      </div>
    </div>
  )
}
