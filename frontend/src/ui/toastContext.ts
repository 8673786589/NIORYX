import { createContext, useContext } from 'react'

export type ToastTone = 'info' | 'success' | 'danger'

export type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
}

export const ToastContext = createContext<((toast: ToastInput) => void) | null>(null)

/** Show a short message: const toast = useToast(); toast({ title: 'Saved' }) */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast must be used inside <ToastProvider>.')
  return show
}
