import React, { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
// import { useToast } from '../../components/ui/use-toast'
import { useSignIn } from '../../features/auth/hooks'
// Login en la misma ventana: sin popup ni postMessage
import { z } from 'zod'

const signInSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres'),
  company_id: z.string().optional(),
})

export const LoginPage: React.FC = () => {
  const signInMutation = useSignIn()
  const [activeTab, setActiveTab] = useState<'google' | 'email'>('google')
  const [form, setForm] = useState({ email: '', password: '', company_id: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const baseUrl = useMemo(() => import.meta.env.VITE_API_BASE_URL as string | undefined, [])

  const onSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    const parse = signInSchema.safeParse(form)
    if (!parse.success) {
      const errs: Record<string, string> = {}
      parse.error.issues.forEach((i) => {
        errs[i.path[0] as string] = i.message
      })
      setErrors(errs)
      return
    }
    setErrors({})
    signInMutation.mutate({
      email: form.email,
      password: form.password,
      company_id: form.company_id || undefined,
    })
  }

  const goGoogle = () => {
    // Usar scopes mínimos para login; las integraciones se gestionan aparte
    const isDev = import.meta.env.MODE === 'development'
    const target = `${baseUrl ?? ''}/auth/google/start${isDev ? '?mode=stub' : ''}`
    window.location.replace(target)
  }

  // Sin comportamiento de popup: el login ocurre en esta misma ventana

  return (
    <div className="min-h-screen flex items-center justify-center bg-magicmint/30 dark:bg-richblack px-4">
      <div className="w-full max-w-5xl bg-white dark:bg-richblack rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left hero panel */}
        <div className="relative p-8 md:p-10 bg-richblack">
          <div className="absolute top-6 left-6 text-maxgreenyellow text-3xl">*</div>
          <div className="rounded-2xl bg-cloud/10 dark:bg-cloud/5 backdrop-blur-sm p-6 md:p-8 h-full flex flex-col justify-end">
            <div className="text-cloud/90 text-sm mb-2">Puedes fácilmente</div>
            <h2 className="text-cloud font-semibold text-2xl md:text-3xl leading-snug">
              Accede a tu hub personal para claridad y productividad
            </h2>
          </div>
        </div>
        {/* Right form panel */}
        <div className="p-8 md:p-10">
          <div className="flex items-center gap-2 text-portlandorange mb-2">
            <span className="text-xl">*</span>
            <h1 className="text-2xl font-bold text-richblack dark:text-cloud">Login</h1>
          </div>
          <p className="text-sm text-richblack/70 dark:text-cloud/70 mb-6">
            Accede a tus tareas, notas y proyectos en cualquier momento y lugar.
          </p>

          {/* Tabs */}
          <div className="inline-flex rounded-md border border-columbia dark:border-richblack mb-5" role="tablist" aria-label="Login tabs">
            <button
              role="tab"
              aria-selected={activeTab === 'google'}
              className={`px-4 py-2 text-sm ${activeTab === 'google' ? 'bg-columbia/30 dark:bg-richblack/60' : ''}`}
              onClick={() => setActiveTab('google')}
            >
              Google
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'email'}
              className={`px-4 py-2 text-sm ${activeTab === 'email' ? 'bg-columbia/30 dark:bg-richblack/60' : ''}`}
              onClick={() => setActiveTab('email')}
            >
              Email
            </button>
          </div>

          {activeTab === 'google' ? (
            <div className="space-y-4" role="tabpanel">
              <p className="text-sm text-richblack/70 dark:text-cloud/70">Autentícate con tu cuenta de Google.</p>
              <Button className="w-full" onClick={goGoogle}>Continuar con Google</Button>
              {/* Social row mock */}
              <div className="flex items-center gap-3 justify-center text-richblack/50 dark:text-cloud/60 text-xs">
                <span className="h-px w-12 bg-columbia/50" />
                <span>o continúa con</span>
                <span className="h-px w-12 bg-columbia/50" />
              </div>
              <div className="flex items-center justify-center gap-3">
                <button className="rounded-full border border-columbia px-3 py-2 text-xs">Bē</button>
                <button className="rounded-full border border-columbia px-3 py-2 text-xs">G</button>
                <button className="rounded-full border border-columbia px-3 py-2 text-xs">D</button>
              </div>
            </div>
          ) : (
            <form className="space-y-4" role="tabpanel" onSubmit={onSubmitEmail} noValidate>
              <div>
                <Label htmlFor="email">Tu email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  aria-invalid={!!errors.email}
                />
                {errors.email && <div className="text-xs text-red-600 mt-1">{errors.email}</div>}
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  aria-invalid={!!errors.password}
                />
                {errors.password && <div className="text-xs text-red-600 mt-1">{errors.password}</div>}
              </div>
              <div>
                <Label htmlFor="company_id">Company ID (opcional)</Label>
                <Input
                  id="company_id"
                  value={form.company_id}
                  onChange={(e) => setForm((f) => ({ ...f, company_id: e.target.value }))}
                />
                {errors.company_id && <div className="text-xs text-red-600 mt-1">{errors.company_id}</div>}
              </div>
              <Button className="w-full" type="submit" disabled={signInMutation.isPending} aria-busy={signInMutation.isPending}>
                {signInMutation.isPending ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Iniciando…
                  </span>
                ) : (
                  'Get Started'
                )}
              </Button>
              <div className="text-center text-sm">
                ¿No tienes una cuenta?{' '}
                <a href="/signup" className="underline text-portlandorange">Sign up</a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
