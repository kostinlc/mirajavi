export async function mountHubspotForm({ portalId, formId, target }: { portalId: string; formId: string; target: string }) {
  // Cargar script de forms si no existe
  if (!document.getElementById('hs-forms-js')) {
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script')
      s.id = 'hs-forms-js'
      s.src = 'https://js.hsforms.net/forms/v2.js'
      s.async = true
      s.defer = true
      s.onload = () => resolve()
      s.onerror = () => reject(new Error('Failed to load HubSpot forms script'))
      document.head.appendChild(s)
    })
  }
  // @ts-ignore
  if (window['hbspt']?.forms?.create) {
    // @ts-ignore
    window['hbspt'].forms.create({ portalId, formId, target })
  } else {
    throw new Error('HubSpot forms API not available')
  }
}