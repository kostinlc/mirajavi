import React, { useMemo, useState } from 'react'
import { z } from 'zod'
import { Label } from '../../../components/ui/Label'
import { Input } from '../../../components/ui/Input'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { useChangePassword, useDisconnectGoogleAccount, useLogout, useDeleteMyAccount } from '../../../features/account/hooks'
import { useGoogleStatus } from '../../../features/settings/hooks'
import { ConfirmDialog } from '../../../components/settings/ConfirmDialog'

const passwordSchema = z.object({
  current_password: z.string().min(8, 'Clave actual inválida'),
  new_password: z
    .string()
    .min(12, 'Al menos 12 caracteres')
    .regex(/[A-Z]/, 'Debe incluir mayúsculas')
    .regex(/[a-z]/, 'Debe incluir minúsculas')
    .regex(/[0-9]/, 'Debe incluir números')
    .regex(/[^A-Za-z0-9]/, 'Debe incluir símbolos'),
})

export const SecuritySection: React.FC = () => {
  const changePassword = useChangePassword()
  const disconnectGoogle = useDisconnectGoogleAccount()
  const logout = useLogout()
  const google = useGoogleStatus()
  const { toast } = useToast()
  const [pwdForm, setPwdForm] = useState<{ current_password: string; new_password: string }>({ current_password: '', new_password: '' })
  const [pwdErrors, setPwdErrors] = useState<Record<string, string>>({})
  const [openDelete, setOpenDelete] = useState(false)
  const deleteAcc = useDeleteMyAccount()
  const [confirmText, setConfirmText] = useState('')

  const googleConnected = !!google.data?.connected

  const pwdStrength: string = useMemo(() => {
    const np = pwdForm.new_password
    let score = 0
    if (np.length >= 12) score++
    if (/[A-Z]/.test(np)) score++
    if (/[a-z]/.test(np)) score++
    if (/[0-9]/.test(np)) score++
    if (/[^A-Za-z0-9]/.test(np)) score++
    return score >= 4 ? 'fuerte' : score >= 3 ? 'media' : 'débil'
  }, [pwdForm.new_password])

  const onPwdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPwdForm((f) => ({ ...f, [name]: value }))
  }

  const onPwdSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = passwordSchema.safeParse(pwdForm)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((i) => { if (i.path[0]) errs[i.path[0] as string] = i.message })
      setPwdErrors(errs)
      return
    }
    setPwdErrors({})
    await changePassword.mutateAsync(pwdForm)
    setPwdForm({ current_password: '', new_password: '' })
  }

  const onConnectGoogle = () => {
    try {
      window.location.assign('/integrations/google/connect')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar la conexión'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  const onConfirmDelete = async () => {
    if (confirmText.toUpperCase() !== 'ELIMINAR') {
      toast({ title: 'Confirmación inválida', description: 'Escribe ELIMINAR para confirmar', variant: 'error' })
      return
    }
    await deleteAcc.mutateAsync()
    setOpenDelete(false)
    setConfirmText('')
  }

  return (
    <div className="space-y-6">
      {/* Cambiar contraseña */}
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Cambiar contraseña</h3>
        <form onSubmit={onPwdSubmit} className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="current_password">Clave actual</Label>
            <Input id="current_password" name="current_password" type="password" value={pwdForm.current_password} onChange={onPwdChange} aria-invalid={!!pwdErrors.current_password} />
            {pwdErrors.current_password ? <p className="text-red-600 text-xs mt-1">{pwdErrors.current_password}</p> : null}
          </div>
          <div>
            <Label htmlFor="new_password">Nueva clave</Label>
            <Input id="new_password" name="new_password" type="password" value={pwdForm.new_password} onChange={onPwdChange} aria-invalid={!!pwdErrors.new_password} />
            <div className="text-xs opacity-70 mt-1">Fuerza: {pwdStrength}</div>
            {pwdErrors.new_password ? <p className="text-red-600 text-xs mt-1">{pwdErrors.new_password}</p> : null}
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={changePassword.isPending} aria-busy={changePassword.isPending}>
              {changePassword.isPending ? 'Guardando…' : 'Cambiar clave'}
            </Button>
          </div>
        </form>
      </div>

      {/* Google */}
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Google</h3>
        <div className="mt-2 text-sm">
          <p className="mb-1">Estado: {googleConnected ? <span className="text-green-700">Conectado</span> : <span className="text-orange-700">No conectado</span>}</p>
          {google.data?.account_email ? <p>Cuenta: {google.data.account_email}</p> : null}
          <div className="mt-3 flex gap-2">
            {!googleConnected ? (
              <Button onClick={onConnectGoogle}>Conectar</Button>
            ) : (
              <Button variant="secondary" onClick={() => disconnectGoogle.mutate()} disabled={disconnectGoogle.isPending}>
                {disconnectGoogle.isPending ? 'Desconectando…' : 'Desconectar'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Cerrar sesión */}
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Sesión</h3>
        <div className="mt-2">
          <Button variant="secondary" onClick={() => logout.mutate()} disabled={logout.isPending} aria-busy={logout.isPending}>Cerrar sesión</Button>
        </div>
      </div>

      {/* Danger zone: eliminar cuenta */}
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Zona peligrosa</h3>
        <p className="text-xs opacity-70">Eliminar cuenta no se puede deshacer. Si eres admin único, la empresa podría quedar bloqueada.</p>
        <div className="mt-2">
          <Button
            variant="default"
            className="bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800"
            onClick={() => setOpenDelete(true)}
          >
            Eliminar mi cuenta
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={openDelete}
        title="Confirmar eliminación de cuenta"
        description="Primero confirma, luego escribe ELIMINAR para continuar."
        onCancel={() => setOpenDelete(false)}
        onConfirm={() => { /* paso 2 visible abajo */ }}
      />

      {openDelete && (
        <div className="rounded-md border p-3">
          <p className="text-sm">Escribe "ELIMINAR" para confirmar:</p>
          <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="Confirmar eliminación" />
          <div className="mt-2 flex items-center gap-2">
            <Button variant="secondary" onClick={() => { setOpenDelete(false); setConfirmText('') }}>Cancelar</Button>
            <Button
              variant="default"
              className="bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800"
              onClick={onConfirmDelete}
              disabled={deleteAcc.isPending}
              aria-busy={deleteAcc.isPending}
            >
              {deleteAcc.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}