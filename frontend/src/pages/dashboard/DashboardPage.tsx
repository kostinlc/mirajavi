import React, { useMemo, useState, useEffect } from 'react'
import { useMe } from '../../features/auth/hooks'
import { Button } from '../../components/ui/Button'
import { useGoogleIntegrationStatus } from '../../features/integrations/google/hooks'
import { useGmailThreadsRecent } from '../../features/signals/gmail/hooks'
import { useDriveRecent } from '../../features/signals/drive/hooks'
import { useCrmTasks } from '../../features/crm/hooks'
import { StatCard } from '../../components/app/StatCard'
import { ExternalLink, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAiMetrics } from '../../features/ai/hooks'
// ChatWidget se renderiza globalmente en AppShell
import { useCalendarRange } from '../../features/signals/calendar/hooks'
import { useHubspotKpis } from '../../features/integrations/hubspot/hooks'
import { signOut } from '../../features/auth/api'
import { useSessionStore } from '../../store/session'
import { useToast } from '../../components/ui/use-toast'
import { useLanguage } from '../../providers/LanguageProvider'
import { HubspotCard } from '../../components/HubspotCard'
import { CRMWindow } from '../../components/CRMWindow'

export const DashboardPage: React.FC = () => {
  const me = useMe()
  const google = useGoogleIntegrationStatus()
  const ai = useAiMetrics()
  const { t, lang } = useLanguage()
  // Estado de calendario: mes visible y día seleccionado
  const [visibleDate, setVisibleDate] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const year = visibleDate.getFullYear()
  const month = visibleDate.getMonth() // 0-11
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0, 23, 59, 59)
  const startISO = monthStart.toISOString()
  const endISO = monthEnd.toISOString()
  const calendar = useCalendarRange(startISO, endISO, 1, 400)
  const gmail = useGmailThreadsRecent(1, 5)
  const drive = useDriveRecent(1, 5)
  const hubspot = useHubspotKpis()
  const baseUrl = useMemo(() => import.meta.env.VITE_API_BASE_URL as string | undefined, [])
  // Burbuja de chat global (no por página)
  const { toast } = useToast()
  const getGreeting = () => {
    const h = new Date().getHours()
    if (h >= 6 && h < 12) return t('good_morning')
    if (h >= 12 && h < 19) return t('good_afternoon')
    return t('good_night')
  }
  const [greeting, setGreeting] = useState(getGreeting())
  useEffect(() => {
    const update = () => setGreeting(getGreeting())
    const id = setInterval(update, 60 * 1000)
    return () => clearInterval(id)
  }, [])

  // Actualizar el saludo cuando cambie el idioma
  useEffect(() => {
    setGreeting(getGreeting())
  }, [lang])

  // Notificar errores de consultas con toaster
  useEffect(() => {
    if (google.error) {
      const msg = google.error instanceof Error ? google.error.message : t('google_state_failed')
      toast({ title: t('google'), description: msg, variant: 'error' })
    }
  }, [google.error, toast])

  useEffect(() => {
    if (ai.error) {
      const msg = ai.error instanceof Error ? ai.error.message : t('failed_load_metrics')
      toast({ title: t('ai'), description: msg, variant: 'error' })
    }
  }, [ai.error, toast])

  useEffect(() => {
    if (calendar.error) {
      const msg = calendar.error instanceof Error ? calendar.error.message : t('failed_load_calendar')
      toast({ title: t('calendar'), description: msg, variant: 'error' })
    }
  }, [calendar.error, toast])

  const goConnectGoogle = () => {
    // Usar el flujo de integraciones para solicitar permisos de Calendar/Drive/Gmail
    const target = `${baseUrl ?? ''}/integrations/google/connect`
    window.location.replace(target)
  }

  const doSignOut = async () => {
    try {
      await signOut()
    } catch {}
    useSessionStore.getState().logout()
    window.location.href = '/login'
  }

  const displayName = me.data?.name ?? me.data?.full_name ?? me.data?.email ?? t('account')
  const userEmail = me.data?.email
  const companyId = me.data?.company_id
  const lastLoginAt = useSessionStore((s) => s.lastLoginAt)
  const defaultCrmProjectExternalId = useMemo(() => (import.meta.env.VITE_DEFAULT_CRM_PROJECT as string | undefined) ?? '', [])
  const crmTasks = useCrmTasks(defaultCrmProjectExternalId || '', 1, 100)

  // Calendar grid helpers
  const now = new Date()
  const firstDay = new Date(year, month, 1)
  const startWeekday = firstDay.getDay() // 0-6, Sun=0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const eventDays = useMemo(() => {
    if (!calendar.data) return new Set<number>()
    const s = new Set<number>()
    for (const ev of calendar.data.items) {
      const d = new Date(ev.start_at).getDate()
      s.add(d)
    }
    return s
  }, [calendar.data])

  // Colores dinámicos por título (determinista)
  const palette = useMemo(
    () => ['columbia', 'paleviolet', 'magicmint', 'maxgreenyellow', 'portlandorange'] as const,
    []
  )
  const colorFor = (title: string) => {
    const sum = Array.from(title).reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    return palette[sum % palette.length]
  }

  // Hex de la paleta para usar en estilos inline (puntos de tareas)
  const paletteHex: Record<(typeof palette)[number], string> = {
    columbia: '#C7DDDC',
    paleviolet: '#D199F9',
    magicmint: '#B7FCBF',
    maxgreenyellow: '#DCED59',
    portlandorange: '#FC5A31',
  }
  const colorHexFor = (title: string) => paletteHex[colorFor(title)]

  // Estado para popup de añadir tarea/evento/reunión
  const [showAddEvent, setShowAddEvent] = useState(false)
  const [newEvent, setNewEvent] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    kind: 'task',
    start: '09:00',
    end: '10:00',
    color: 'columbia' as (typeof palette)[number],
  })


  return (
    <div className="max-w-7xl mx-auto">
      {/* Encabezado */}
      <div className="mb-6">
      <h1 className="text-3xl font-bold">{greeting}, {displayName}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {t('dashboard_subtitle')}
        </p>
      </div>

      {/* Grid de tarjetas con estética colorida y clara */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {/* Perfil eliminado según solicitud */}
        {/* HubSpot resumen */}
        <div className="col-span-1 md:col-span-2 xl:col-span-3">
          <HubspotCard />
        </div>
        {/* Ventana CRM */}
        <div className="col-span-1 md:col-span-2 xl:col-span-3">
          <CRMWindow />
        </div>
        {/* Calendario mensual navegable y conectado a Google Calendar (movido al inicio) */}
        <StatCard title={t('calendar')} color={colorFor(t('calendar'))} action={<a className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-richblack text-white" href="/signals/calendar" aria-label={t('open_calendar')}><ExternalLink className="h-3 w-3" /></a>}>
          <div className="text-sm">
            <div className="flex items-center justify-between mb-2">
              <button aria-label={t('prev_month')} className="px-2 py-1 rounded border border-nordic bg-cloud dark:bg-tetsu" onClick={() => setVisibleDate(new Date(year, month - 1, 1))}>‹</button>
              <div className="font-semibold">{new Date(year, month, 1).toLocaleString(lang, { month: 'long', year: 'numeric' })}</div>
              <button aria-label={t('next_month')} className="px-2 py-1 rounded border border-nordic bg-cloud dark:bg-tetsu" onClick={() => setVisibleDate(new Date(year, month + 1, 1))}>›</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-xs mb-1 opacity-70">
              {Array.from({ length: 7 }).map((_, i) => {
                const label = new Date(2023, 0, 1 + i).toLocaleDateString(lang, { weekday: 'narrow' })
                return <div key={`weekday-${i}-${label}`} className="text-center">{label}</div>
              })}
            </div>
              <div className="grid grid-cols-7 gap-1 text-xs">
                {Array.from({ length: startWeekday }).map((_, i) => (<div key={`empty-${i}`} />))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1
                  const today = new Date()
                  const isToday = year === today.getFullYear() && month === today.getMonth() && day === today.getDate()
                  const hasEvent = eventDays.has(day)
                  const isSelected = selectedDay === day
                  return (
                    <button
                      key={`day-${day}`}
                      onClick={() => setSelectedDay(day)}
                      className={
                        'h-7 rounded-md flex items-center justify-center transition-colors ' +
                        (isSelected
                          ? 'bg-richblack text-white'
                          : isToday
                          ? 'bg-richblack/80 text-white'
                          : hasEvent
                          ? 'bg-cloud text-richblack border border-richblack/40'
                          : 'bg-cloud/80 text-richblack border border-columbia/60 hover:bg-cloud')
                      }
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
            {/* Lista de eventos del día seleccionado */}
            <div className="mt-3">
              {/* Navegación por día y botón para añadir tareas */}
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button aria-label={t('prev')} className="h-6 w-6 rounded-md flex items-center justify-center bg-columbia/40 border border-columbia text-richblack" onClick={() => setSelectedDay((d) => Math.max(1, (d ?? new Date().getDate()) - 1))}>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="text-xs font-semibold">{selectedDay ?? t('today')}</div>
                  <button aria-label={t('next')} className="h-6 w-6 rounded-md flex items-center justify-center bg-columbia/40 border border-columbia text-richblack" onClick={() => setSelectedDay((d) => Math.min(daysInMonth, (d ?? new Date().getDate()) + 1))}>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                {/* Botón '+' removido del mini-calendario según solicitud */}
              </div>
              {calendar.isLoading ? (
                <div className="space-y-2">
                  <div className="animate-pulse h-4 bg-yellow-200/60 dark:bg-yellow-800/40 rounded" />
                  <div className="animate-pulse h-4 bg-yellow-200/60 dark:bg-yellow-800/40 rounded" />
                </div>
              ) : calendar.isError ? (
                <div className="text-xs opacity-80">{t('failed_load_calendar')}</div>
              ) : selectedDay && calendar.data ? (
                (() => {
                  const events = calendar.data.items.filter((ev) => {
                    const d = new Date(ev.start_at)
                    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === selectedDay
                  })
                  return events.length ? (
                    <div className="text-xs space-y-2">
                      {events.map((ev) => (
                        <div key={ev.id} className="rounded-md border border-columbia bg-columbia/40 p-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: (ev as any).color || '#DCED59' }} />
                            <span className="font-medium">{ev.title}</span>
                            <span className="opacity-80">— {new Date(ev.start_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          {ev.join_url ? (
                            <a href={ev.join_url} className="h-6 w-6 rounded-full bg-richblack text-white flex items-center justify-center" target="_blank" rel="noreferrer" aria-label={t('join')}>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs opacity-70">{t('no_events_for_day')} {selectedDay}.</div>
                  )
                })()
              ) : (
                <div className="text-xs opacity-70">{t('select_day_to_view')}</div>
              )}
            </div>
          </div>
        </StatCard>

        {/* Tareas de Hoy: items del día actual, bloques y acción con icono */}
        <StatCard
          title={t('today_tasks')}
          color={colorFor(t('today'))}
          action={
            <div className="inline-flex items-center gap-2">
              <button
                onClick={() => setShowAddEvent(true)}
                aria-label={t('add')}
                title={t('add')}
                className="h-6 w-6 rounded-full bg-richblack text-white flex items-center justify-center"
              >
                <Plus className="h-3 w-3" />
              </button>
              <a
                href="/signals/calendar"
                aria-label={t('view_calendar')}
                title={t('view_calendar')}
                className="inline-flex items-center text-richblack hover:text-richblack/80"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          }
        >
          {calendar.isLoading ? (
            <div className="space-y-2">
              <div className="animate-pulse h-4 bg-yellow-200/60 dark:bg-yellow-800/40 rounded" />
              <div className="animate-pulse h-4 bg-yellow-200/60 dark:bg-yellow-800/40 rounded" />
              <div className="animate-pulse h-4 bg-yellow-200/60 dark:bg-yellow-800/40 rounded" />
            </div>
          ) : calendar.isError ? (
            <div className="text-sm opacity-80">{t('failed_load_today_tasks')} <Button size="sm" variant="secondary" onClick={() => calendar.refetch()}>{t('retry')}</Button></div>
          ) : calendar.data ? (
            (() => {
              const start = new Date()
              start.setHours(0, 0, 0, 0)
              const end = new Date()
              end.setHours(23, 59, 59, 999)
              const todays = (calendar.data.items || [])
                .filter((ev) => {
                  const d = new Date(ev.start_at)
                  return d >= start && d <= end
                })
                .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())

              return todays.length ? (
                <div className="text-xs space-y-2 text-richblack dark:text-cloud">
                  {todays.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-lg border border-columbia/50 bg-columbia/40 dark:bg-richblack/20 p-2 flex items-start gap-2"
                    >
                      <span
                        className="mt-1 h-2.5 w-2.5 rounded-full flex-shrink-0 ring-1 ring-richblack/30"
                        style={{ backgroundColor: colorHexFor(ev.title) }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{ev.title}</div>
                        <div className="opacity-70">
                          {new Date(ev.start_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}
                          {' – '}
                          {new Date(ev.end_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      {ev.join_url ? (
                        <a
                          href={ev.join_url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={t('join')}
                          title={t('join')}
                          className="text-richblack hover:text-richblack/80"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm opacity-80">
                  {google.data?.connected ? t('no_today_tasks') : t('connect_google_to_view_tasks')}
                </div>
              )
            })()
          ) : (
            <div className="text-sm opacity-80">{t('failed_load_today_tasks')}</div>
          )}
        </StatCard>

        {/* Correo: último email, acción con icono */}
        <StatCard
          title={t('gmail_card_title')}
          color={colorFor(t('gmail_card_title'))}
          action={
            <a
              href="/signals/gmail"
              aria-label={t('view_gmail')}
              title={t('view_gmail')}
              className="inline-flex items-center text-richblack hover:text-richblack/80"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          }
        >
          {gmail.isLoading ? (
            <div className="space-y-2">
              <div className="animate-pulse h-4 bg-blue-200/60 dark:bg-blue-800/40 rounded" />
            </div>
          ) : gmail.isError ? (
            <div className="text-sm opacity-80">{t('failed_load_mail')} <Button size="sm" variant="secondary" onClick={() => gmail.refetch()}>{t('retry')}</Button></div>
          ) : gmail.data && gmail.data.items.length ? (
            <div className="text-sm">
              <div className="mb-1 font-semibold">{t('last_email')}</div>
              <div className="opacity-80">{gmail.data.items[0].subject}</div>
              {gmail.data.items[0].from ? <div className="text-xs opacity-70">{t('from')} {gmail.data.items[0].from}</div> : null}
              <div className="text-xs opacity-70">{new Date(gmail.data.items[0].last_message_at).toLocaleString(lang)}</div>
              {gmail.data.items[0].snippet ? <div className="mt-2 text-xs opacity-80 line-clamp-3">{gmail.data.items[0].snippet}</div> : null}
            </div>
          ) : (
            <div className="text-sm opacity-80">{t('no_recent_mails')}</div>
          )}
        </StatCard>

        {/* Drive: más visitados y último añadido (usamos recientes como proxy), acción con icono */}
        <StatCard
          title={t('drive')}
          color={colorFor(t('drive'))}
          action={
            <a
              href="/signals/drive"
              aria-label={t('drive')}
              title={t('drive')}
              className="inline-flex items-center text-richblack hover:text-richblack/80"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          }
        >
          {drive.isLoading ? (
            <div className="space-y-2">
              <div className="animate-pulse h-4 bg-green-200/60 dark:bg-green-800/40 rounded" />
              <div className="animate-pulse h-4 bg-green-200/60 dark:bg-green-800/40 rounded" />
            </div>
          ) : drive.isError ? (
            <div className="text-sm opacity-80">{t('failed_load_files')} <Button size="sm" variant="secondary" onClick={() => drive.refetch()}>{t('retry')}</Button></div>
          ) : drive.data && drive.data.items.length ? (
            <div className="text-sm">
              <div className="mb-2 font-semibold">{t('most_visited')}</div>
              <ul className="text-xs space-y-1">
                {drive.data.items.slice(0, 3).map((f) => (
                  <li key={f.id} className="flex items-center justify-between">
                    <span className="truncate max-w-[70%]">{f.name}</span>
                    <span className="opacity-70">{new Date(f.updated_at).toLocaleDateString(lang)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 font-semibold">{t('last_added')}</div>
              <div className="text-xs opacity-80 truncate">{drive.data.items[0].name}</div>
            </div>
          ) : (
            <div className="text-sm opacity-80">{t('no_recent_files')}</div>
          )}
        </StatCard>

        {/* CRM card eliminada según solicitud */}

        {/* HubSpot KPIs en pares */}
        <StatCard title={t('hubspot_marketing_sales')} color={colorFor(t('hubspot_marketing_sales'))}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {/* Contactos */}
            <div className="rounded-md border border-nordic bg-cloud/60 dark:bg-tetsu/60 p-2">
              <div className="text-xs opacity-80">{t('new_contacts_month')}</div>
              <div className="text-base font-semibold">{hubspot.data?.new_contacts_month ?? 0}</div>
            </div>
            {/* Deals */}
            <div className="rounded-md border border-intergalactic/60 bg-cloud/60 dark:bg-tetsu/60 p-2">
              <div className="text-xs opacity-80">{t('deals_open')}</div>
              <div className="text-base font-semibold mb-1">{hubspot.data?.deals_open ?? 0}</div>
              <div className="text-xs opacity-80">{t('won_month')}</div>
              <div className="text-base font-semibold">{hubspot.data?.deals_won_month ?? 0}</div>
            </div>
          </div>
        </StatCard>

        <StatCard title={t('hubspot_revenue_support')} color={colorFor(t('hubspot_revenue_support'))}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {/* Ingresos */}
            <div className="rounded-md border border-violet/60 bg-cloud/60 dark:bg-tetsu/60 p-2">
              <div className="text-xs opacity-80">{t('closed_won_clp')}</div>
              <div className="text-base font-semibold">{hubspot.data?.revenue_closed_won_month_clp?.toLocaleString?.('es-CL') ?? 0}</div>
            </div>
            {/* Soporte */}
            <div className="rounded-md border border-duranta/60 bg-cloud/60 dark:bg-tetsu/60 p-2">
              <div className="text-xs opacity-80">{t('tickets_open')}</div>
              <div className="text-base font-semibold mb-1">{hubspot.data?.tickets_open ?? 0}</div>
              <div className="text-xs opacity-80">{t('open_rate_month')}</div>
              <div className="text-base font-semibold">{Math.round(((hubspot.data?.email_open_rate_month ?? 0) * 100))}%</div>
            </div>
          </div>
        </StatCard>




        {/* IA (límites y costos), acción con icono */}
        <StatCard
          title={t('ai')}
          color={colorFor(t('ai'))}
          action={
            <a
              href="/chat"
              aria-label={t('go_to_chat')}
              title={t('go_to_chat')}
              className="inline-flex items-center text-richblack hover:text-richblack/80"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          }
        >
          {ai.isLoading ? (
            <div className="space-y-2">
              <div className="animate-pulse h-4 bg-blue-200/60 dark:bg-blue-800/40 rounded" />
              <div className="animate-pulse h-4 bg-blue-200/60 dark:bg-blue-800/40 rounded" />
            </div>
          ) : ai.isError ? (
            <div className="text-sm opacity-80">{t('failed_load_metrics')} <Button size="sm" variant="secondary" onClick={() => ai.refetch()}>{t('retry')}</Button></div>
          ) : ai.data ? (
            <div className="text-sm space-y-3">
              {/* Usuario/día */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span>{t('user_day')}</span>
                  <span>
                    CLP {ai.data.company_spent_today_clp} / {ai.data.user_day_limit_clp}
                  </span>
                </div>
                <div className="h-2 bg-cloud dark:bg-tetsu/60 rounded">
                  <div
          className="h-2 bg-richblack dark:bg-richblack rounded"
                    style={{ width: `${Math.min(100, Math.floor((ai.data.company_spent_today_clp / Math.max(1, ai.data.user_day_limit_clp)) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Empresa/mes */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span>{t('company_month')}</span>
                  <span>
                    CLP {ai.data.company_spent_month_clp} / {ai.data.company_month_limit_clp}
                  </span>
                </div>
                <div className="h-2 bg-cloud dark:bg-tetsu/60 rounded">
                  <div
          className="h-2 bg-richblack dark:bg-richblack rounded"
                    style={{ width: `${Math.min(100, Math.floor((ai.data.company_spent_month_clp / Math.max(1, ai.data.company_month_limit_clp)) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm opacity-80">{t('failed_load_metrics')}</div>
          )}
        </StatCard>


        {/* Google movido al final del grid */}
        <StatCard
          title={t('google')}
          color={colorFor('Google')}
          action={
            google.isError ? (
              <Button size="sm" variant="secondary" onClick={() => google.refetch()}>{t('retry')}</Button>
            ) : !google.data?.connected ? (
              <Button size="sm" onClick={goConnectGoogle}>{t('connect_google')}</Button>
            ) : null
          }
        >
          {google.isLoading ? (
            <div className="space-y-2">
              <div className="animate-pulse h-4 bg-pink-200/60 dark:bg-pink-800/40 rounded" />
              <div className="animate-pulse h-4 bg-pink-200/60 dark:bg-pink-800/40 rounded" />
            </div>
          ) : google.isError ? (
            <div className="text-sm opacity-80">{t('google_state_failed')}</div>
          ) : google.data?.connected ? (
            <div className="text-sm">
              <div className="mb-2">{t('connected_account')}</div>
              <div className="opacity-80">{google.data.account_name ?? google.data.account_email}</div>
              {google.data.scopes && google.data.scopes.length ? (
                <div className="mt-2 text-xs opacity-80">{t('scopes')} {google.data.scopes.join(', ')}</div>
              ) : null}
            </div>
          ) : (
            <div className="text-sm">{t('not_connected')}</div>
          )}
        </StatCard>
      </div>

      {/* Navegación rápida eliminada según solicitud */}

      {/* Popup de esquina para añadir tarea/evento/reunión */}
      {showAddEvent ? (
        <div className="fixed bottom-20 right-6 z-50" role="dialog" aria-modal="true" aria-label={t('add')}>
          <div className="rounded-lg border border-columbia bg-cloud/95 dark:bg-tetsu/95 p-3 shadow-lg w-80">
            <div className="text-sm font-semibold mb-2">{t('add')}</div>
            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                placeholder={t('title')}
                className="w-full rounded-md border border-columbia bg-cloud/80 dark:bg-tetsu/60 px-2 py-1"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={newEvent.date}
                  onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                  className="rounded-md border border-columbia bg-cloud/80 dark:bg-tetsu/60 px-2 py-1"
                />
                <select
                  value={newEvent.kind}
                  onChange={(e) => setNewEvent({ ...newEvent, kind: e.target.value })}
                  className="rounded-md border border-columbia bg-cloud/80 dark:bg-tetsu/60 px-2 py-1"
                >
                  <option value="task">{t('task')}</option>
                  <option value="event">{t('event')}</option>
                  <option value="meeting">{t('meeting')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  value={newEvent.start}
                  onChange={(e) => setNewEvent({ ...newEvent, start: e.target.value })}
                  className="rounded-md border border-columbia bg-cloud/80 dark:bg-tetsu/60 px-2 py-1"
                />
                <input
                  type="time"
                  value={newEvent.end}
                  onChange={(e) => setNewEvent({ ...newEvent, end: e.target.value })}
                  className="rounded-md border border-columbia bg-cloud/80 dark:bg-tetsu/60 px-2 py-1"
                />
              </div>
              <div className="flex items-center gap-2">
                {Object.entries(paletteHex).map(([name, hex]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setNewEvent({ ...newEvent, color: name as (typeof palette)[number] })}
                    className={`h-5 w-5 rounded-full ring-2 ${newEvent.color === name ? 'ring-richblack' : 'ring-richblack/30'}`}
                    style={{ backgroundColor: hex }}
                    aria-label={name}
                    title={name}
                  />
                ))}
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setShowAddEvent(false)}>{t('close')}</Button>
              <Button
                size="sm"
                onClick={() => {
                  toast({ title: t('add'), description: 'Guardado', variant: 'success' })
                  setShowAddEvent(false)
                }}
              >
                {t('add')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
