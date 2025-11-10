import React from 'react'
import { mountHubspotForm } from '../lib/hubspotForms'

export const LeadsPage: React.FC = () => {
  const containerRef = React.useRef<HTMLDivElement | null>(null)

  // Ejemplo comentado de montaje (coloca tu formId real)
  // React.useEffect(() => {
  //   mountHubspotForm({
  //     portalId: import.meta.env.VITE_HUBSPOT_PORTAL_ID as string,
  //     formId: 'REEMPLAZA_CON_TU_FORM_ID',
  //     target: '#hs-form',
  //   })
  // }, [])

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Leads</h1>
      <div id="hs-form" ref={containerRef} className="min-h-[200px] border rounded p-4" />
      <p className="text-sm opacity-80 mt-2">Habilita ENABLE_FORMS y coloca tu formId real para montar el formulario.</p>
    </div>
  )
}