import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
// import { useToast } from '../../components/ui/use-toast'
import { useSignUp } from '../../features/auth/hooks'
import { z } from 'zod'
import { toErrorMessage } from '../../lib/errors'

const signUpSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres'),
  full_name: z.string().min(1, 'Ingresa tu nombre'),
  company_name: z.string().min(1, 'Ingresa el nombre de la empresa'),
})

export const SignUpPage: React.FC = () => {
  const signUpMutation = useSignUp()
  const [form, setForm] = useState({ email: '', password: '', full_name: '', company_name: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parse = signUpSchema.safeParse(form)
    if (!parse.success) {
      const errs: Record<string, string> = {}
      parse.error.issues.forEach((i) => {
        errs[i.path[0] as string] = i.message
      })
      setErrors(errs)
      return
    }
    setErrors({})
    signUpMutation.mutate({
      email: form.email,
      password: form.password,
      full_name: form.full_name,
      company_name: form.company_name,
    })
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">Crear cuenta</h1>
      <form className="space-y-3" onSubmit={onSubmit} noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} aria-invalid={!!errors.email} />
          {errors.email && <div className="text-xs text-red-600 mt-1">{errors.email}</div>}
        </div>
        <div>
          <Label htmlFor="password">Clave</Label>
          <Input id="password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} aria-invalid={!!errors.password} />
          {errors.password && <div className="text-xs text-red-600 mt-1">{errors.password}</div>}
        </div>
        <div>
          <Label htmlFor="full_name">Nombre completo</Label>
          <Input id="full_name" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} aria-invalid={!!errors.full_name} />
          {errors.full_name && <div className="text-xs text-red-600 mt-1">{errors.full_name}</div>}
        </div>
        <div>
          <Label htmlFor="company_name">Empresa</Label>
          <Input id="company_name" value={form.company_name} onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))} aria-invalid={!!errors.company_name} />
          {errors.company_name && <div className="text-xs text-red-600 mt-1">{errors.company_name}</div>}
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={signUpMutation.isPending} aria-busy={signUpMutation.isPending}>
            {signUpMutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Registrando…
              </span>
            ) : (
              'Registrarme'
            )}
          </Button>
          <a href="/login" className="text-sm underline">Ya tengo cuenta</a>
        </div>
      </form>
    </div>
  )
}