import React, { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/use-toast'
import { ConfirmDialog } from '../../../components/settings/ConfirmDialog'
import { useRequestDataExport, useDeleteOrganization } from '../../../features/settings/hooks'

export const PrivacySection: React.FC = () => {
  const requestExport = useRequestDataExport()
  const deleteOrg = useDeleteOrganization()
  const { toast } = useToast()
  const [exportRequested, setExportRequested] = useState(false)
  const [openDelete, setOpenDelete] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [stepTwo, setStepTwo] = useState(false)

  const onExport = async () => {
    try {
      const res = await requestExport.mutateAsync()
      if (res.status === 'requested') setExportRequested(true)
      toast({ title: 'Solicitud enviada', description: 'Exportación de datos solicitada', variant: 'success' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al solicitar exportación'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  const onDelete = () => {
    setOpenDelete(true)
    setStepTwo(false)
    setConfirmText('')
  }

  const onConfirmStepOne = () => {
    setOpenDelete(false)
    setStepTwo(true)
  }

  const onConfirmDelete = async () => {
    if (confirmText !== 'ELIMINAR') {
      toast({ title: 'Confirmación inválida', description: 'Escribe ELIMINAR para continuar', variant: 'error' })
      return
    }
    try {
      await deleteOrg.mutateAsync()
      toast({ title: 'Empresa eliminada', description: 'La organización ha sido marcada para eliminación', variant: 'success' })
      setStepTwo(false)
      setConfirmText('')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar organización'
      toast({ title: 'Error', description: msg, variant: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-md border p-3">
        <h3 className="font-semibold">Exportar datos</h3>
        <p className="text-sm opacity-70">Se enviará una solicitud y verás el estado como "solicitado".</p>
        <div className="mt-2 flex items-center gap-2">
          <Button onClick={onExport} disabled={requestExport.isPending || exportRequested} aria-busy={requestExport.isPending}>
            {exportRequested ? 'Solicitado' : requestExport.isPending ? 'Solicitando…' : 'Exportar datos'}
          </Button>
        </div>
      </div>

      <div className="rounded-md border p-3">
        <h3 className="font-semibold text-red-700">Eliminar empresa (Danger Zone)</h3>
        <p className="text-sm opacity-70">Esta acción es irreversible. Requiere confirmación en dos pasos.</p>
        {!stepTwo ? (
          <div className="mt-2">
            <Button
              variant="default"
              className="bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800"
              onClick={onDelete}
            >
              Eliminar empresa
            </Button>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-sm">Escribe <span className="font-semibold">ELIMINAR</span> para confirmar.</p>
            <input
              className="mt-1 w-full rounded border px-2 py-1"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              aria-label="Confirmar eliminación"
            />
            <div className="mt-2 flex items-center gap-2">
              <Button variant="secondary" onClick={() => { setStepTwo(false); setConfirmText('') }}>Cancelar</Button>
              <Button
                variant="default"
                className="bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800"
                onClick={onConfirmDelete}
                disabled={deleteOrg.isPending}
                aria-busy={deleteOrg.isPending}
              >
                {deleteOrg.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={openDelete}
        title="Confirmar eliminación"
        description="¿Estás seguro de eliminar la empresa?"
        onCancel={() => setOpenDelete(false)}
        onConfirm={onConfirmStepOne}
      />
    </div>
  )
}