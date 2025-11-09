import React, { useMemo, useState, useEffect } from 'react'
import { useToast } from '../../components/ui/use-toast'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useGoogleIntegrationStatus } from '../../features/integrations/google/hooks'
import { useCalendarRange, useCreateCalendarEvent } from '../../features/signals/calendar/hooks'
import type { CalendarEvent, Paginated } from '../../features/signals/calendar/api'
import { CalendarDays, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../providers/LanguageProvider'

export const CalendarPage: React.FC = () => {
  const { toast } = useToast()
  const { lang, t } = useLanguage()
  const google = useGoogleIntegrationStatus()
  const [view, setView] = useState<'day' | 'week' | 'month' | 'year'>('month')
  const [currentDate, setCurrentDate] = useState<Date>(new Date())
  const [query, setQuery] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [localEvents, setLocalEvents] = useState<(CalendarEvent & { color?: string })[]>([])

  const startEnd = useMemo(() => {
    const d = new Date(currentDate)
    let start: Date
    let end: Date
    if (view === 'day') {
      start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0)
      end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59)
    } else if (view === 'week') {
      const day = d.getDay()
      start = new Date(d)
      start.setDate(d.getDate() - day)
      start.setHours(0, 0, 0, 0)
      end = new Date(start)
      end.setDate(start.getDate() + 6)
      end.setHours(23, 59, 59, 999)
    } else if (view === 'month') {
      start = new Date(d.getFullYear(), d.getMonth(), 1)
      end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
    } else {
      start = new Date(d.getFullYear(), 0, 1)
      end = new Date(d.getFullYear(), 11, 31, 23, 59, 59)
    }
    return { startISO: start.toISOString(), endISO: end.toISOString(), start, end }
  }, [currentDate, view])

  const calendar = useCalendarRange(startEnd.startISO, startEnd.endISO, 1, 400)

  useEffect(() => {
    if (calendar.error) {
      const msg = calendar.error.message
      toast({ title: t('calendar_error_title'), description: msg, variant: 'error' })
    }
  }, [calendar.error, toast])

  const items: (CalendarEvent & { color?: string })[] = useMemo(() => {
    const fetched = (calendar.data as Paginated<CalendarEvent> | undefined)?.items ?? []
    // Mezclar y desduplicar por id
    const byId = new Map<string, CalendarEvent & { color?: string }>()
    for (const it of [...fetched, ...localEvents]) {
      byId.set(it.id, it)
    }
    let merged = Array.from(byId.values())
    if (!query) return merged
    const q = query.toLowerCase()
    merged = merged.filter((it) => it.title.toLowerCase().includes(q))
    return merged
  }, [calendar.data, localEvents, query])

  const goPrev = () => {
    const d = new Date(currentDate)
    if (view === 'day') d.setDate(d.getDate() - 1)
    else if (view === 'week') d.setDate(d.getDate() - 7)
    else if (view === 'month') d.setMonth(d.getMonth() - 1)
    else d.setFullYear(d.getFullYear() - 1)
    setCurrentDate(d)
  }
  const goNext = () => {
    const d = new Date(currentDate)
    if (view === 'day') d.setDate(d.getDate() + 1)
    else if (view === 'week') d.setDate(d.getDate() + 7)
    else if (view === 'month') d.setMonth(d.getMonth() + 1)
    else d.setFullYear(d.getFullYear() + 1)
    setCurrentDate(d)
  }
  const goToday = () => setCurrentDate(new Date())

  type NewEventForm = {
    title: string
    date: string
    start_time: string
    end_time: string
    kind: 'reunion' | 'tarea' | 'evento'
    color: string
  }
  const paletteHex = {
    columbia: '#C7DDDC',
    richblack: '#004638',
    paleviolet: '#D199F9',
    magicmint: '#B7FCBF',
    maxgreenyellow: '#DCED59',
    portlandorange: '#FC5A31',
  }
  const kindColor: Record<NewEventForm['kind'], string> = {
    reunion: paletteHex.columbia,
    tarea: paletteHex.portlandorange,
    evento: paletteHex.magicmint,
  }
  const [form, setForm] = useState<NewEventForm>({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    start_time: '09:00',
    end_time: '10:00',
    kind: 'reunion',
    color: kindColor.reunion,
  })

  const createMutation = useCreateCalendarEvent()
  const onAddEvent = async () => {
    const start = new Date(`${form.date}T${form.start_time}:00`)
    const end = new Date(`${form.date}T${form.end_time}:00`)
    if (end <= start) {
      toast({ title: t('invalid_range'), description: t('end_after_start'), variant: 'error' })
      return
    }
    const title = `${form.title} (${form.kind})`
    // Mapear color hex a colorId de Google cercano
    const googleColorIdByHex: Record<string, string> = {
      [paletteHex.columbia]: '7',
      [paletteHex.magicmint]: '2',
      [paletteHex.paleviolet]: '3',
      [paletteHex.portlandorange]: '11',
      [paletteHex.maxgreenyellow]: '5',
    }
    const colorId = googleColorIdByHex[form.color]
    try {
      const created = await createMutation.mutateAsync({ title, start_at: start.toISOString(), end_at: end.toISOString(), color_id: colorId })
      const ev: CalendarEvent & { color?: string } = { ...created, color: form.color }
      setLocalEvents((prev) => [...prev, ev])
      setShowAdd(false)
      toast({ title: t('calendar'), description: 'Evento creado en Google Calendar.', variant: 'success' })
    } catch (e: any) {
      toast({ title: t('calendar_error_title'), description: e?.message || 'No se pudo crear el evento.', variant: 'error' })
    }
  }

  const daysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const startWeekday = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  const weekdayNames = useMemo(() => (
    lang === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] :
    lang === 'pt' ? ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] :
    ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  ), [lang])
  const monthNames = useMemo(() => (
    lang === 'en' ? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] :
    lang === 'pt' ? ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'] :
    ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
  ), [lang])

  const eventsOnDay = (d: Date) => {
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0)
    const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59)
    return items.filter((ev) => {
      const s = new Date(ev.start_at)
      return s >= dayStart && s <= dayEnd
    })
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">{t('calendar')}</h1>
      <div className="text-xs opacity-70 mb-3">{t('calendar_views_help')}</div>

      <div className="mb-3 flex items-center gap-2">
        <div className="inline-flex rounded-md border" role="tablist" aria-label={t('calendar')}>
          {(['day','week','month','year'] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              className={`px-3 py-1 text-sm ${view === v ? 'bg-gray-100 dark:bg-gray-800' : ''}`}
              onClick={() => setView(v)}
            >
              {v === 'day' ? t('day') : v === 'week' ? t('week') : v === 'month' ? t('month') : t('year')}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-1 ml-2">
          <Button variant="secondary" size="sm" onClick={goPrev} aria-label={t('prev')}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="secondary" size="sm" onClick={goNext} aria-label={t('next')}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="secondary" size="sm" onClick={goToday}>{t('today')}</Button>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Input placeholder={t('search_events')} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('search_events')} />
          <Button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2" aria-label={t('add_event')}>
            <Plus className="h-4 w-4" /> {t('add')}
          </Button>
        </div>
      </div>

      {calendar.isLoading ? (
        <div className="space-y-2">
          <div className="animate-pulse h-4 bg-maxgreenyellow/50 dark:bg-maxgreenyellow/30 rounded" />
          <div className="animate-pulse h-4 bg-maxgreenyellow/50 dark:bg-maxgreenyellow/30 rounded" />
          <div className="animate-pulse h-4 bg-maxgreenyellow/50 dark:bg-maxgreenyellow/30 rounded" />
        </div>
      ) : calendar.isError ? (
        <div className="text-sm opacity-80">{t('failed_load_calendar')}</div>
      ) : (
        <div>
          {view === 'day' && (
            <div className="rounded-md border p-3">
              <div className="text-sm font-semibold mb-2">
                {weekdayNames[currentDate.getDay()]} {currentDate.getDate()} {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </div>
              <ul className="space-y-2 text-sm">
                {eventsOnDay(currentDate).map((ev) => (
                  <li key={ev.id} className="rounded-md border p-2 flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: (ev as any).color ?? paletteHex.columbia }} />
                    <div className="flex-1">
                      <div className="font-medium">{ev.title}</div>
                      <div className="text-xs opacity-80">
                        {new Date(ev.start_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}
                        {' – '}
                        {new Date(ev.end_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </li>
                ))}
                {eventsOnDay(currentDate).length === 0 && (
                  <div className="text-xs opacity-70">{t('no_events')}</div>
                )}
              </ul>
            </div>
          )}

          {view === 'week' && (
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 7 }).map((_, i) => {
                const day = new Date(startEnd.start)
                day.setDate(startEnd.start.getDate() + i)
                return (
                  <div key={i} className="rounded-md border p-2">
                    <div className="text-xs font-semibold mb-1">
                      {weekdayNames[day.getDay()]} {day.getDate()} {monthNames[day.getMonth()]}
                    </div>
                    <ul className="space-y-1 text-xs">
                      {eventsOnDay(day).map((ev) => (
                        <li key={ev.id} className="rounded border px-1 py-0.5 flex items-center gap-1">
                          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: (ev as any).color ?? paletteHex.magicmint }} />
                          <span className="truncate">{ev.title}</span>
                        </li>
                      ))}
                      {eventsOnDay(day).length === 0 && (
                        <div className="opacity-50">—</div>
                      )}
                    </ul>
                  </div>
                )
              })}
            </div>
          )}

          {view === 'month' && (
            <div className="rounded-md border p-2">
              <div className="text-sm font-semibold mb-2">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {weekdayNames.map((w) => (
                  <div key={w} className="text-xs font-medium opacity-70">{w}</div>
                ))}
                {Array.from({ length: startWeekday(currentDate) }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth(currentDate) }).map((_, i) => {
                  const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), i + 1)
                  const dayEvents = eventsOnDay(d)
                  return (
                    <div key={i} className="min-h-[80px] rounded border p-1">
                      <div className="text-[11px] font-semibold mb-1">{i + 1}</div>
                      <ul className="space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <li key={ev.id} className="text-[11px] rounded px-1 py-0.5 flex items-center gap-1 border">
                            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: (ev as any).color ?? paletteHex.portlandorange }} />
                            <span className="truncate">{ev.title}</span>
                          </li>
                        ))}
                        {dayEvents.length > 3 && (
                          <div className="text-[10px] opacity-70">+{dayEvents.length - 3} {t('more_suffix')}</div>
                        )}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {view === 'year' && (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 12 }).map((_, m) => {
                const count = items.filter((ev) => new Date(ev.start_at).getMonth() === m).length
                return (
                  <div key={m} className="rounded-md border p-2">
                    <div className="text-sm font-semibold">{monthNames[m]}</div>
                    <div className="text-xs opacity-70">{count} {t('events_count_suffix')}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-[95vw] max-w-md rounded-lg border bg-white p-4 dark:bg-gray-900">
            <div className="mb-2 flex items-center gap-2"><CalendarDays className="h-4 w-4" /><div className="text-sm font-medium">{t('new_event')}</div></div>
            <div className="space-y-2 text-sm">
              <div>
                <label className="text-xs">{t('title')}</label>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs">{t('date')}</label>
                  <Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs">{t('type')}</label>
                  <select
                    className="w-full border rounded px-2 py-1"
                    value={form.kind}
                    onChange={(e) => {
                      const k = e.target.value as NewEventForm['kind']
                      setForm((f) => ({ ...f, kind: k, color: kindColor[k] }))
                    }}
                  >
                    <option value="reunion">{t('meeting')}</option>
                    <option value="tarea">{t('task')}</option>
                    <option value="evento">{t('event')}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs">{t('start_time')}</label>
                  <Input type="time" value={form.start_time} onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs">{t('end_time')}</label>
                  <Input type="time" value={form.end_time} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-xs">{t('color')}</label>
                <div className="mt-1 flex items-center gap-2">
                  {Object.entries(paletteHex).map(([name, hex]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, color: hex }))}
                      aria-label={`Elegir color ${name}`}
                      title={name}
                      className={`h-6 w-6 rounded-full border ${form.color === hex ? 'ring-2 ring-richblack border-richblack' : 'border-nordic'} focus:outline-none`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowAdd(false)}>{t('cancel')}</Button>
              <Button onClick={onAddEvent}>{t('save')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
