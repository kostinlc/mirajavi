import React from 'react'
import { Button } from '../ui/Button'

type ConfirmDialogProps = {
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  description,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  open,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative z-10 w-[460px] max-w-[95vw] rounded-lg border border-intergalactic/40 bg-white dark:bg-gray-900 p-4">
        <h3 className="text-base font-semibold">{title}</h3>
        {description ? <p className="text-xs opacity-70 mt-1">{description}</p> : null}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} aria-label={cancelText}>{cancelText}</Button>
          <Button variant="default" onClick={onConfirm} aria-label={confirmText}>{confirmText}</Button>
        </div>
      </div>
    </div>
  )
}