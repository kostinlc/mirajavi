import React, { useState } from 'react'
import { Label } from '../../../components/ui/Label'
import { Input } from '../../../components/ui/Input'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { ConfirmDialog } from '../../../components/settings/ConfirmDialog'
import { useGoogleStatus, useDisconnectGoogle, useUpdateCrmSettings } from '../../../features/settings/hooks'

export const IntegrationsSection: React.FC = () => {
  const { data: google, isLoading: loadingGoogle } = useGoogleStatus()
  const disconnectGoogle = useDisconnectGoogle()
  const { toast } = useToast()
  const [crmToken, setCrmToken] = useState('')
  const updateCrm = useUpdateCrmSettings()
  const [openDisconnect, setOpenDisconnect] = useState(false)

  const onConnectGoogle = () => {
    try {
      window.location.assign('/integrations/google/connect')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar la conexión'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  const onConfirmDisconnect = async () => {
    try {
      await disconnectGoogle.mutateAsync()
      toast({ title: 'Google desconectado', description: 'Se revocó la integración', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al desconectar'
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setOpenDisconnect(false)
    }
  }

  const onSaveCrm = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateCrm.mutateAsync({ hubspot_private_app_token: crmToken })
      setCrmToken('') // no exponer secreto tras guardar
      toast({ title: 'CRM actualizado', description: 'Token guardado correctamente', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar CRM'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Google</h3>
        {loadingGoogle ? (
          <div className="animate-pulse h-10 bg-nordic/40 rounded mt-2" />
        ) : (
          <div className="mt-2 text-sm">
            <p className="mb-1">
              Estado: {google?.connected ? <span className="text-green-700">Conectado</span> : <span className="text-orange-700">No conectado</span>}
            </p>
            {google?.account_email ? <p>Cuenta: {google.account_email}</p> : null}
            {google?.scopes && google.scopes.length > 0 ? (
              <p className="mt-1 opacity-70">Scopes: {google.scopes.join(', ')}</p>
            ) : null}
            <div className="mt-3 flex gap-2">
              {!google?.connected ? (
                <Button onClick={onConnectGoogle}>Conectar</Button>
              ) : (
                <Button variant="secondary" onClick={() => setOpenDisconnect(true)} disabled={disconnectGoogle.isPending}>
                  {disconnectGoogle.isPending ? 'Desconectando…' : 'Desconectar'}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-md border p-3">
        <h3 className="font-semibold">CRM (HubSpot)</h3>
        <form onSubmit={onSaveCrm} className="mt-2 space-y-2">
          <div>
            <Label htmlFor="crm_token">Token de App Privada</Label>
            <Input id="crm_token" type="password" value={crmToken} onChange={(e) => setCrmToken(e.target.value)} placeholder="PAT-xxxx" />
            <p className="text-xs opacity-60 mt-1">Solo escritura. No se mostrará tras guardar.</p>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={updateCrm.isPending} aria-busy={updateCrm.isPending}>
              {updateCrm.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={openDisconnect}
        title="Desconectar Google"
        description="Esto revocará el acceso de la app a tu cuenta de Google."
        onCancel={() => setOpenDisconnect(false)}
        onConfirm={onConfirmDisconnect}
      />
    </div>
  )
}