import React, { useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Input } from '../../../components/ui/Input'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { useGeneralSettings, useUpdateGeneralSettings } from '../../../features/settings/hooks'

const schema = z.object({
  company_name: z.string().min(2, 'Nombre muy corto'),
  timezone: z.string().min(3, 'Timezone inválido'),
  locale: z.enum(['es-CL', 'en-US', 'pt-BR']),
  date_format: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  theme: z.enum(['auto', 'light', 'dark']),
})

export const GeneralSection: React.FC = () => {
  const { data, isLoading } = useGeneralSettings()
  const update = useUpdateGeneralSettings()
  const { toast } = useToast()
  const [form, setForm] = useState<z.infer<typeof schema>>({
    company_name: '',
    timezone: 'America/Santiago',
    locale: 'es-CL',
    date_format: 'DD/MM/YYYY',
    theme: 'auto',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (data) setForm({ ...data })
  }, [data])

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = schema.safeParse(form)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((it) => {
        if (it.path[0]) errs[String(it.path[0])] = it.message
      })
      setErrors(errs)
      toast({ title: 'Errores de validación', description: 'Revisa los campos en rojo', variant: 'error' })
      return
    }
    setErrors({})
    try {
      await update.mutateAsync(parsed.data)
      toast({ title: 'Cambios guardados', description: 'Configuración general actualizada', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  const localeOptions = useMemo(() => [
    { value: 'es-CL', label: 'Español (Chile)' },
    { value: 'en-US', label: 'English (US)' },
    { value: 'pt-BR', label: 'Português (Brasil)' },
  ], [])

  const dateFormats = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']

  if (isLoading && !data) {
    return <div className="animate-pulse h-24 bg-nordic/40 rounded" />
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="company_name">Nombre de la empresa</Label>
        <Input id="company_name" name="company_name" value={form.company_name} onChange={onChange} aria-invalid={!!errors.company_name} />
        {errors.company_name ? <p className="text-red-600 text-xs mt-1">{errors.company_name}</p> : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="timezone">Zona horaria</Label>
          <Input id="timezone" name="timezone" value={form.timezone} onChange={onChange} aria-invalid={!!errors.timezone} placeholder="America/Santiago" />
          {errors.timezone ? <p className="text-red-600 text-xs mt-1">{errors.timezone}</p> : null}
        </div>
        <div>
          <Label htmlFor="locale">Idioma</Label>
          <select id="locale" name="locale" value={form.locale} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            {localeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {errors.locale ? <p className="text-red-600 text-xs mt-1">{errors.locale}</p> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="date_format">Formato de fecha</Label>
          <select id="date_format" name="date_format" value={form.date_format} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            {dateFormats.map((fmt) => (
              <option key={fmt} value={fmt}>{fmt}</option>
            ))}
          </select>
          {errors.date_format ? <p className="text-red-600 text-xs mt-1">{errors.date_format}</p> : null}
        </div>
        <div>
          <Label htmlFor="theme">Tema</Label>
          <select id="theme" name="theme" value={form.theme} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
            <option value="auto">Automático</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </select>
          {errors.theme ? <p className="text-red-600 text-xs mt-1">{errors.theme}</p> : null}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={update.isPending} aria-busy={update.isPending}>
          {update.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}