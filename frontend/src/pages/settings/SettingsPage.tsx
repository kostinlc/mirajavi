import React, { useMemo, useState, useEffect } from 'react'
import { useMe } from '../../features/auth/hooks'
import { useToast } from '../../components/ui/use-toast'
import { SectionCard } from '../../components/settings/SectionCard'
import { GeneralSection } from './sections/GeneralSection'
import { IntegrationsSection } from './sections/IntegrationsSection'
import { AISection } from './sections/AISection'
import { NotificationsSection } from './sections/NotificationsSection'
import { SecuritySection } from './sections/SecuritySection'
import { PrivacySection } from './sections/PrivacySection'
import { useLanguage } from '../../providers/LanguageProvider'

type TabKey = 'general' | 'integrations' | 'ai' | 'notifications' | 'security' | 'privacy'

export const SettingsPage: React.FC = () => {
  const me = useMe()
  const { toast } = useToast()
  const { t } = useLanguage()
  const [tab, setTab] = useState<TabKey>('general')

  const tabs: { key: TabKey; label: string }[] = useMemo(() => [
    { key: 'general', label: t('settings') + ' / General' },
    { key: 'integrations', label: t('settings') + ' / Integraciones' },
    { key: 'ai', label: t('settings') + ' / IA' },
    { key: 'notifications', label: t('settings') + ' / Notificaciones' },
    { key: 'security', label: t('settings') + ' / Seguridad' },
    { key: 'privacy', label: t('settings') + ' / Privacidad' },
  ], [t])

  // Permisos: solo admin
  useEffect(() => {
    if (me.data && me.data.role !== 'admin') {
      toast({ title: 'No tienes permisos', description: 'Redirigiendo al Dashboard', variant: 'error' })
      window.location.replace('/dashboard')
    }
  }, [me.data, toast])

  return (
    <div className="max-w-5xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">{t('settings')}</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            className={
              'px-3 py-1 rounded-md border text-sm ' +
              (tb.key === tab ? 'bg-intergalactic text-white border-intergalactic' : 'bg-white dark:bg-gray-900 border-nordic hover:bg-nordic/40 dark:hover:bg-intergalactic/20')
            }
            onClick={() => setTab(tb.key)}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="space-y-6">
        {tab === 'general' && (
          <SectionCard title="General" description="Nombre, idioma, formato de fecha y tema.">
            <GeneralSection />
          </SectionCard>
        )}

        {tab === 'integrations' && (
          <SectionCard title="Integraciones" description="Google y CRM (HubSpot).">
            <IntegrationsSection />
          </SectionCard>
        )}

        {tab === 'ai' && (
          <SectionCard title="IA" description="Modos, límites y seguridad.">
            <AISection />
          </SectionCard>
        )}

        {tab === 'notifications' && (
          <SectionCard title="Notificaciones" description="Canales, frecuencia y tipos.">
            <NotificationsSection />
          </SectionCard>
        )}

        {tab === 'security' && (
          <SectionCard title="Seguridad" description="Métodos de acceso y orígenes permitidos.">
            <SecuritySection />
          </SectionCard>
        )}

        {tab === 'privacy' && (
          <SectionCard title="Privacidad" description="Exportación de datos y eliminación de empresa.">
            <PrivacySection />
          </SectionCard>
        )}
      </div>
    </div>
  )
}
