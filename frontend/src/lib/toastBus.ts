export type ToastBusMessage = {
  title?: string
  description?: string
  variant?: 'default' | 'success' | 'error'
  durationMs?: number
}

export const TOAST_EVENT = 'app:toast'

export function emitToast(msg: ToastBusMessage) {
  try {
    const ev = new CustomEvent(TOAST_EVENT, { detail: msg })
    window.dispatchEvent(ev)
  } catch {}
}