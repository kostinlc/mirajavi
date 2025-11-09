import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Input } from '../../../components/ui/Input'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { useAiSettings, useUpdateAiSettings, useBudgets } from '../../../features/settings/hooks'

const schema = z.object({
  ai_default_mode: z.enum(['standard', 'premium']),
  ai_max_cost_per_user_day_clp: z.number().min(0),
  ai_max_cost_per_company_month_clp: z.number().min(0),
  ai_cache_enabled: z.boolean(),
  ai_safety_level: z.enum(['low', 'medium', 'high']),
})

export const AISection: React.FC = () => {
  const { data, isLoading } = useAiSettings()
  const update = useUpdateAiSettings()
  const budgets = useBudgets()
  const { toast } = useToast()
  const [form, setForm] = useState<z.infer<typeof schema>>({
    ai_default_mode: 'standard',
    ai_max_cost_per_user_day_clp: 0,
    ai_max_cost_per_company_month_clp: 0,
    ai_cache_enabled: true,
    ai_safety_level: 'medium',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (data) setForm({ ...data })
  }, [data])

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as any
    const val = type === 'checkbox' ? !!checked : value
    setForm((f) => ({ ...f, [name]: type === 'number' ? Number(val) : val }))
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
      toast({ title: 'Cambios guardados', description: 'Configuración de IA actualizada', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  if (isLoading && !data) return <div className="animate-pulse h-24 bg-nordic/40 rounded" />

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="ai_default_mode">Modo por defecto</Label>
            <select id="ai_default_mode" name="ai_default_mode" value={form.ai_default_mode} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </select>
            {errors.ai_default_mode ? <p className="text-red-600 text-xs mt-1">{errors.ai_default_mode}</p> : null}
          </div>
          <div>
            <Label htmlFor="ai_safety_level">Nivel de seguridad</Label>
            <select id="ai_safety_level" name="ai_safety_level" value={form.ai_safety_level} onChange={onChange} className="mt-1 w-full rounded border px-2 py-1">
              <option value="low">Bajo</option>
              <option value="medium">Medio</option>
              <option value="high">Alto</option>
            </select>
            {errors.ai_safety_level ? <p className="text-red-600 text-xs mt-1">{errors.ai_safety_level}</p> : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="ai_max_cost_per_user_day_clp">Máximo por usuario / día (CLP)</Label>
            <Input id="ai_max_cost_per_user_day_clp" name="ai_max_cost_per_user_day_clp" type="number" value={form.ai_max_cost_per_user_day_clp} onChange={onChange} />
            {errors.ai_max_cost_per_user_day_clp ? <p className="text-red-600 text-xs mt-1">{errors.ai_max_cost_per_user_day_clp}</p> : null}
          </div>
          <div>
            <Label htmlFor="ai_max_cost_per_company_month_clp">Máximo por empresa / mes (CLP)</Label>
            <Input id="ai_max_cost_per_company_month_clp" name="ai_max_cost_per_company_month_clp" type="number" value={form.ai_max_cost_per_company_month_clp} onChange={onChange} />
            {errors.ai_max_cost_per_company_month_clp ? <p className="text-red-600 text-xs mt-1">{errors.ai_max_cost_per_company_month_clp}</p> : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input id="ai_cache_enabled" name="ai_cache_enabled" type="checkbox" checked={form.ai_cache_enabled} onChange={onChange} />
          <Label htmlFor="ai_cache_enabled">Cache de IA habilitada</Label>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={update.isPending} aria-busy={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>

      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Límites</h3>
        {budgets.isLoading || !budgets.data ? (
          <div className="animate-pulse h-10 bg-nordic/40 rounded mt-2" />
        ) : (
          <div className="mt-2 space-y-2 text-sm">
            <div>
              <p>Empresa mes: {budgets.data.company_month_spent_clp} / {budgets.data.company_month_limit_clp} CLP</p>
              <div className="h-2 bg-nordic/30 rounded">
                <div className="h-2 bg-intergalactic rounded" style={{ width: `${Math.min(100, (budgets.data.company_month_spent_clp / Math.max(1, budgets.data.company_month_limit_clp)) * 100)}%` }} />
              </div>
            </div>
            <div>
              <p>Usuario día: {budgets.data.user_day_spent_clp} / {budgets.data.user_day_limit_clp} CLP</p>
              <div className="h-2 bg-nordic/30 rounded">
                <div className="h-2 bg-intergalactic rounded" style={{ width: `${Math.min(100, (budgets.data.user_day_spent_clp / Math.max(1, budgets.data.user_day_limit_clp)) * 100)}%` }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}