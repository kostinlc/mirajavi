import * as React from 'react'
import { twMerge } from 'tailwind-merge'
import { ToastMessage, useToast } from './use-toast'
import { useLanguage } from '../../providers/LanguageProvider'

export const Toaster: React.FC = () => {
  const { toasts, dismiss } = useToast()
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((t) => (
        <Toast key={t.id} msg={t} onClose={() => t.id && dismiss(t.id)} />
      ))}
    </div>
  )
}

const Toast: React.FC<{ msg: ToastMessage; onClose: () => void }> = ({ msg, onClose }) => {
  const { t } = useLanguage()
  const variant = msg.variant ?? 'default'
  const base = 'rounded-md shadow text-sm p-3 w-80 flex items-start gap-2 border'
  const classes =
    variant === 'success'
      ? 'bg-green-50 text-green-900 border-green-200 dark:bg-green-950 dark:text-green-100 dark:border-green-900'
      : variant === 'error'
        ? 'bg-red-50 text-red-900 border-red-200 dark:bg-red-950 dark:text-red-100 dark:border-red-900'
        : 'bg-gray-50 text-gray-900 border-gray-200 dark:bg-gray-900 dark:text-gray-100 dark:border-gray-800'
  return (
    <div className={twMerge(base, classes)} role="status" aria-live="polite">
      <div className="flex-1">
        {msg.title && <div className="font-medium">{msg.title}</div>}
        {msg.description && <div className="text-xs opacity-80">{msg.description}</div>}
      </div>
      <button className="text-xs opacity-75 hover:opacity-100" onClick={onClose} aria-label={t('close')}>✕</button>
    </div>
  )
}