import React, { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { useSignIn, useSignUp } from '../../features/auth/hooks'
import { z } from 'zod'
// import { toErrorMessage } from '../../lib/errors'

const signInSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres'),
  company_id: z.string().optional(),
})

const signUpSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres'),
  full_name: z.string().min(1, 'Ingresa tu nombre'),
  company_name: z.string().min(1, 'Ingresa el nombre de la empresa'),
})

export const AuthWindowPage: React.FC = () => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const signInMutation = useSignIn()
  const signUpMutation = useSignUp()
  const [formIn, setFormIn] = useState({ email: '', password: '', company_id: '' })
  const [formUp, setFormUp] = useState({ email: '', password: '', full_name: '', company_name: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const baseUrl = useMemo(() => import.meta.env.VITE_API_BASE_URL as string | undefined, [])

  const submitSignIn = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    const parsed = signInSchema.safeParse(formIn)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((i) => {
        const key = (i.path[0] as string) ?? 'form'
        errs[key] = i.message
      })
      setErrors(errs)
      return
    }
    setErrors({})
    signInMutation.mutate(parsed.data)
  }

  const submitSignUp = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    const parsed = signUpSchema.safeParse(formUp)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((i) => {
        const key = (i.path[0] as string) ?? 'form'
        errs[key] = i.message
      })
      setErrors(errs)
      return
    }
    setErrors({})
    signUpMutation.mutate(parsed.data)
  }

  const goGoogle = () => {
    // Usar scopes mínimos para login; permisos completos se solicitan desde Integraciones
    const isDev = import.meta.env.MODE === 'development'
    const target = `${baseUrl ?? ''}/auth/google/start${isDev ? '?mode=stub' : ''}`
    window.location.replace(target)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fb] px-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left hero panel */}
        <div className="relative p-8 md:p-10 bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500">
          <div className="absolute top-6 left-6 text-white text-3xl">*</div>
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-6 md:p-8 h-full flex flex-col justify-end">
            <div className="text-white/90 text-sm mb-2">Puedes fácilmente</div>
            <h2 className="text-white font-semibold text-2xl md:text-3xl leading-snug">
              Accede a tu hub personal para claridad y productividad
            </h2>
          </div>
        </div>
        {/* Right form panel */}
        <div className="p-8 md:p-10">
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <span className="text-xl">*</span>
            <h1 className="text-2xl font-bold">Autenticación</h1>
          </div>
          <p className="text-sm text-gray-600 mb-6">
            Inicia sesión o crea tu cuenta en una ventana independiente.
          </p>

          {/* Tabs Sign in / Sign up */}
          <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-800 mb-5" role="tablist" aria-label="Auth tabs">
            <button
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => setMode('signin')}
              className={`px-4 py-2 text-sm ${mode === 'signin' ? 'bg-gray-100 font-medium' : ''}`}
            >
              Sign in con correo
            </button>
            <button
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => setMode('signup')}
              className={`px-4 py-2 text-sm border-l ${mode === 'signup' ? 'bg-gray-100 font-medium' : ''}`}
            >
              Sign up con correo
            </button>
            <button
              role="tab"
              aria-selected={false}
              onClick={goGoogle}
              className="px-4 py-2 text-sm border-l"
            >
              Google
            </button>
          </div>

          {mode === 'signin' && (
            <form onSubmit={submitSignIn} className="space-y-5" aria-label="Sign in form">
              <div className="space-y-2">
                <Label htmlFor="email-in">Tu email</Label>
                <Input id="email-in" type="email" value={formIn.email} onChange={(e) => setFormIn((s) => ({ ...s, email: e.target.value }))} placeholder="tu@email.com" />
                {errors.email && <p className="text-red-600 text-xs">{errors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password-in">Password</Label>
                <Input id="password-in" type="password" value={formIn.password} onChange={(e) => setFormIn((s) => ({ ...s, password: e.target.value }))} placeholder="********" />
                {errors.password && <p className="text-red-600 text-xs">{errors.password}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-in">Company ID (opcional)</Label>
                <Input id="company-in" value={formIn.company_id} onChange={(e) => setFormIn((s) => ({ ...s, company_id: e.target.value }))} placeholder="abc-123" />
                {errors.company_id && <p className="text-red-600 text-xs">{errors.company_id}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={signInMutation.isPending}>
                {signInMutation.isPending ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Iniciando…</span>
                ) : (
                  'Get Started'
                )}
              </Button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={submitSignUp} className="space-y-5" aria-label="Sign up form">
              <div className="space-y-2">
                <Label htmlFor="email-up">Tu email</Label>
                <Input id="email-up" type="email" value={formUp.email} onChange={(e) => setFormUp((s) => ({ ...s, email: e.target.value }))} placeholder="tu@email.com" />
                {errors.email && <p className="text-red-600 text-xs">{errors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password-up">Password</Label>
                <Input id="password-up" type="password" value={formUp.password} onChange={(e) => setFormUp((s) => ({ ...s, password: e.target.value }))} placeholder="********" />
                {errors.password && <p className="text-red-600 text-xs">{errors.password}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="name-up">Nombre completo</Label>
                <Input id="name-up" value={formUp.full_name} onChange={(e) => setFormUp((s) => ({ ...s, full_name: e.target.value }))} placeholder="Tu nombre" />
                {errors.full_name && <p className="text-red-600 text-xs">{errors.full_name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-up">Nombre de la empresa</Label>
                <Input id="company-up" value={formUp.company_name} onChange={(e) => setFormUp((s) => ({ ...s, company_name: e.target.value }))} placeholder="Mi empresa" />
                {errors.company_name && <p className="text-red-600 text-xs">{errors.company_name}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={signUpMutation.isPending}>
                {signUpMutation.isPending ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Creando…</span>
                ) : (
                  'Crear cuenta'
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}