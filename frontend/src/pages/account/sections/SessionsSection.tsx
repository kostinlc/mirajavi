import React, { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/settings/ConfirmDialog'
import { useSessions, useRevokeOtherSessions } from '../../../features/account/hooks'

export const SessionsSection: React.FC = () => {
  const { data, isLoading } = useSessions()
  const revoke = useRevokeOtherSessions()
  const [openConfirm, setOpenConfirm] = useState(false)

  const onConfirmRevoke = async () => {
    try {
      await revoke.mutateAsync()
    } finally {
      setOpenConfirm(false)
    }
  }

  return (
    <div className="space-y-3">
      {isLoading && !data ? (
        <div className="animate-pulse h-24 bg-nordic/40 rounded" />
      ) : (
        <div className="rounded-md border p-3 text-sm">
          <p className="font-medium mb-2">Sesiones activas</p>
          {data && data.length ? (
            <ul className="space-y-1">
              {data.map((s) => (
                <li key={s.id} className="flex items-center justify-between">
                  <span className="truncate max-w-[70%]">
                    {s.device ?? 'Dispositivo'} · {s.ip ?? 'IP desconocida'} · {s.last_seen ? new Date(s.last_seen).toLocaleString() : '—'}
                  </span>
                  {s.current ? <span className="text-xs px-2 py-0.5 rounded bg-nordic/50">Actual</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="opacity-70">No hay sesiones activas.</p>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => setOpenConfirm(true)} disabled={revoke.isPending} aria-busy={revoke.isPending}>
          {revoke.isPending ? 'Cerrando…' : 'Cerrar otras sesiones'}
        </Button>
      </div>

      <ConfirmDialog
        open={openConfirm}
        title="Cerrar otras sesiones"
        description="Mantendrá la sesión actual y cerrará el resto."
        onCancel={() => setOpenConfirm(false)}
        onConfirm={onConfirmRevoke}
      />
    </div>
  )
}