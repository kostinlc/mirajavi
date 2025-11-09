import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { useNotificationsSettings, useUpdateNotificationsSettings } from '../../../features/settings/hooks'

const schema = z.object({
  email_enabled: z.boolean(),
  in_app_enabled: z.boolean(),
  digest_frequency: z.enum(['daily', 'weekly']),
  signals_updates: z.boolean(),
  crm_sync_status: z.boolean(),
  ai_budget_threshold: z.boolean(),
})

export const NotificationsSection: React.FC = () => {
  const { data, isLoading } = useNotificationsSettings()
  const update = useUpdateNotificationsSettings()
  const { toast } = useToast()
  const [form, setForm] = useState<z.infer<typeof schema>>({
    email_enabled: true,
    in_app_enabled: true,
    digest_frequency: 'daily',
    signals_updates: true,
    crm_sync_status: true,
    ai_budget_threshold: true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (data) setForm({ ...data })
  }, [data])

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, type } = e.target as any
    const value = type === 'checkbox' ? (e.target as any).checked : (e.target as any).value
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
      toast({ title: 'Cambios guardados', description: 'Notificaciones actualizadas', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  if (isLoading && !data) return <div className="animate-pulse h-24 bg-nordic/40 rounded" />

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input id="email_enabled" name="email_enabled" type="checkbox" checked={form.email_enabled} onChange={onChange} />
            <Label htmlFor="email_enabled">Email habilitado</Label>
          </div>
          <div className="flex items-center gap-2">
            <input id="in_app_enabled" name="in_app_enabled" type="checkbox" checked={form.in_app_enabled} onChange={onChange} />
            <Label htmlFor="in_app_enabled">In-app habilitado</Label>
          </div>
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

      <div className="rounded-md border p-3 space-y-2">
        <p className="font-medium">Tipos</p>
        <div className="flex items-center gap-2">
          <input id="signals_updates" name="signals_updates" type="checkbox" checked={form.signals_updates} onChange={onChange} />
          <Label htmlFor="signals_updates">Actualizaciones de señales</Label>
        </div>
        <div className="flex items-center gap-2">
          <input id="crm_sync_status" name="crm_sync_status" type="checkbox" checked={form.crm_sync_status} onChange={onChange} />
          <Label htmlFor="crm_sync_status">Estado de sincronización CRM</Label>
        </div>
        <div className="flex items-center gap-2">
          <input id="ai_budget_threshold" name="ai_budget_threshold" type="checkbox" checked={form.ai_budget_threshold} onChange={onChange} />
          <Label htmlFor="ai_budget_threshold">Umbral de presupuesto IA</Label>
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