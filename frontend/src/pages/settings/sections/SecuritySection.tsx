import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { useSecuritySettings, useUpdateSecuritySettings } from '../../../features/settings/hooks'

const schema = z.object({
  email_password_enabled: z.boolean(),
  google_oauth_enabled: z.boolean(),
})

export const SecuritySection: React.FC = () => {
  const { data, isLoading } = useSecuritySettings()
  const update = useUpdateSecuritySettings()
  const { toast } = useToast()
  const [form, setForm] = useState<z.infer<typeof schema>>({
    email_password_enabled: true,
    google_oauth_enabled: true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (data) setForm({
      email_password_enabled: !!data.email_password_enabled,
      google_oauth_enabled: !!data.google_oauth_enabled,
    })
  }, [data])

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target
    setForm((f) => ({ ...f, [name]: checked }))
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
      toast({ title: 'Cambios guardados', description: 'Seguridad actualizada', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  if (isLoading && !data) return <div className="animate-pulse h-24 bg-nordic/40 rounded" />

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center gap-2">
          <input id="email_password_enabled" name="email_password_enabled" type="checkbox" checked={form.email_password_enabled} onChange={onChange} />
          <Label htmlFor="email_password_enabled">Acceso por email/contraseña habilitado</Label>
        </div>
        <div className="flex items-center gap-2">
          <input id="google_oauth_enabled" name="google_oauth_enabled" type="checkbox" checked={form.google_oauth_enabled} onChange={onChange} />
          <Label htmlFor="google_oauth_enabled">Google OAuth habilitado</Label>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={update.isPending} aria-busy={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>

      <div className="rounded-md border p-3 text-sm">
        <p className="font-medium">Orígenes permitidos</p>
        <p className="opacity-70">Configurable en backend por ahora.</p>
        <ul className="list-disc ml-5 mt-2">
          {data?.allowed_origins?.map((o) => (
            <li key={o}>{o}</li>
          )) || <li className="opacity-70">No configurado</li>}
        </ul>
      </div>

      <div className="rounded-md border p-3 text-sm">
        <p className="font-medium">Sesiones activas</p>
        <p>Conteo: {data?.active_sessions_count ?? 0}</p>
        <div className="mt-2">
          <Button variant="secondary" onClick={() => (window.location.href = '/account')}>Ver en Cuenta</Button>
        </div>
      </div>
    </div>
  )
}