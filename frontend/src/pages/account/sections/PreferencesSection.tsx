import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Button } from '../../../components/ui/Button'
import { useMyPreferences, useUpdateMyPreferences } from '../../../features/account/hooks'
import type { MyPreferences } from '../../../features/account/api'
import { useLanguage } from '../../../providers/LanguageProvider'
import { useUIStore } from '../../../store/ui'

const schema = z.object({
  theme: z.enum(['auto', 'light', 'dark']),
  language: z.enum(['es-CL', 'en-US']),
  time_format: z.enum(['24h', '12h']),
  notifications_in_app: z.boolean(),
  digest_frequency: z.enum(['daily', 'weekly']),
})

export const PreferencesSection: React.FC = () => {
  const { data, isLoading } = useMyPreferences()
  const update = useUpdateMyPreferences()
  const [form, setForm] = useState<MyPreferences>({
    theme: 'auto',
    language: 'es-CL',
    time_format: '24h',
    notifications_in_app: true,
    digest_frequency: 'weekly',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { setLang } = useLanguage()
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const currentTheme = useUIStore((s) => s.theme)

  useEffect(() => {
    if (data) setForm({ ...data })
  }, [data])

  const onChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const target = e.target as HTMLInputElement | HTMLSelectElement
    const name = target.name
    const value = target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value
    setForm((f) => ({ ...f, [name]: value as any }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = schema.safeParse(form)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((i) => { if (i.path[0]) errs[i.path[0] as string] = i.message })
      setErrors(errs)
      return
    }
    setErrors({})
    await update.mutateAsync(form)
    // Refrescar UI si corresponde
    try {
      if (form.language.startsWith('es')) setLang('es')
      else setLang('en')
    } catch {}
    try {
      if (form.theme !== 'auto') {
        const wantDark = form.theme === 'dark'
        const isDark = currentTheme === 'dark'
        if (wantDark !== isDark) toggleTheme()
      }
    } catch {}
  }

  if (isLoading && !data) return <div className="animate-pulse h-24 bg-nordic/40 rounded" />

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="theme">Tema</Label>
          <select id="theme" name="theme" value={form.theme} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            <option value="auto">Auto</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </select>
          {errors.theme ? <p className="text-red-600 text-xs mt-1">{errors.theme}</p> : null}
        </div>
        <div>
          <Label htmlFor="language">Idioma</Label>
          <select id="language" name="language" value={form.language} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            <option value="es-CL">Español (Chile)</option>
            <option value="en-US">English (US)</option>
          </select>
          {errors.language ? <p className="text-red-600 text-xs mt-1">{errors.language}</p> : null}
        </div>
        <div>
          <Label htmlFor="time_format">Formato de hora</Label>
          <select id="time_format" name="time_format" value={form.time_format} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            <option value="24h">24 horas</option>
            <option value="12h">12 horas</option>
          </select>
          {errors.time_format ? <p className="text-red-600 text-xs mt-1">{errors.time_format}</p> : null}
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input id="notifications_in_app" name="notifications_in_app" type="checkbox" checked={form.notifications_in_app} onChange={onChange} />
            <Label htmlFor="notifications_in_app">Notificaciones in-app</Label>
          </div>
          <div>
            <Label htmlFor="digest_frequency">Frecuencia de digest</Label>
            <select id="digest_frequency" name="digest_frequency" value={form.digest_frequency} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
              <option value="daily">Diario</option>
              <option value="weekly">Semanal</option>
            </select>
            {errors.digest_frequency ? <p className="text-red-600 text-xs mt-1">{errors.digest_frequency}</p> : null}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={update.isPending} aria-busy={update.isPending}>
          {update.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}