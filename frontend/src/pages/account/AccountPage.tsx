import React, { useMemo, useState } from 'react'
import { SectionCard } from '../../components/settings/SectionCard'
import { useMe } from '../../features/auth/hooks'
import { ProfileSection } from './sections/ProfileSection'
import { PreferencesSection } from './sections/PreferencesSection'
import { SessionsSection } from './sections/SessionsSection'
import { SecuritySection } from './sections/SecuritySection'

type TabKey = 'profile' | 'preferences' | 'sessions' | 'security'

export const AccountPage: React.FC = () => {
  const me = useMe()
  const [tab, setTab] = useState<TabKey>('profile')

  const tabs: { key: TabKey; label: string }[] = useMemo(() => [
    { key: 'profile', label: 'Cuenta / Perfil' },
    { key: 'preferences', label: 'Cuenta / Preferencias' },
    { key: 'sessions', label: 'Cuenta / Sesiones' },
    { key: 'security', label: 'Cuenta / Seguridad' },
  ], [])

  return (
    <div className="max-w-5xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-2">Cuenta</h1>
      <div className="text-xs opacity-70 mb-4">
        {me.isLoading && !me.data ? 'Cargando usuario…' : me.data ? `${me.data.full_name ?? me.data.name ?? ''} · ${me.data.email}` : '—'}
      </div>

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
        {tab === 'profile' && (
          <SectionCard title="Perfil" description="Nombre, email, rol y foto.">
            <ProfileSection />
          </SectionCard>
        )}

        {tab === 'preferences' && (
          <SectionCard title="Preferencias" description="Tema, idioma, formato de hora y notificaciones.">
            <PreferencesSection />
          </SectionCard>
        )}

        {tab === 'sessions' && (
          <SectionCard title="Sesiones" description="Sesiones activas por dispositivo e IP.">
            <SessionsSection />
          </SectionCard>
        )}

        {tab === 'security' && (
          <SectionCard title="Seguridad" description="Cambiar contraseña, Google y cerrar sesión.">
            <SecuritySection />
          </SectionCard>
        )}
      </div>
    </div>
  )
}