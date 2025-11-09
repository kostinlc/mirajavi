import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Input } from '../../../components/ui/Input'
import { Button } from '../../../components/ui/Button'
import { useMyProfile, useUpdateMyProfile } from '../../../features/account/hooks'

const schema = z.object({
  full_name: z.string().min(2, 'Nombre muy corto'),
  picture_url: z.string().url('URL inválida').optional().or(z.literal('')),
})

export const ProfileSection: React.FC = () => {
  const me = useMyProfile()
  const update = useUpdateMyProfile()
  const [form, setForm] = useState<{ full_name: string; picture_url?: string }>({ full_name: '', picture_url: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (me.data) {
      setForm({ full_name: me.data.full_name ?? me.data.name ?? '', picture_url: me.data.picture_url ?? '' })
    }
  }, [me.data])

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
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
    await update.mutateAsync({ full_name: form.full_name, picture_url: form.picture_url || undefined })
  }

  if (me.isLoading && !me.data) return <div className="animate-pulse h-24 bg-nordic/40 rounded" />

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="full_name">Nombre completo</Label>
          <Input id="full_name" name="full_name" value={form.full_name} onChange={onChange} aria-invalid={!!errors.full_name} />
          {errors.full_name ? <p className="text-red-600 text-xs mt-1">{errors.full_name}</p> : null}
        </div>
        <div>
          <Label htmlFor="picture_url">URL de foto</Label>
          <Input id="picture_url" name="picture_url" value={form.picture_url ?? ''} onChange={onChange} aria-invalid={!!errors.picture_url} placeholder="https://..." />
          {errors.picture_url ? <p className="text-red-600 text-xs mt-1">{errors.picture_url}</p> : null}
        </div>
      </div>

      <div className="rounded-md border p-3 text-sm">
        <p>Email: {me.data?.email ?? '—'}</p>
        <p>Rol: {me.data?.role ?? '—'}</p>
        <p>Empresa: {me.data?.company_id ?? '—'}</p>
        {me.data?.picture_url ? (
          <div className="mt-2">
            <img src={me.data.picture_url} alt="Foto de perfil" className="h-16 w-16 rounded-full object-cover" />
          </div>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={update.isPending} aria-busy={update.isPending}>
          {update.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}