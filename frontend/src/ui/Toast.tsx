import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react'
import { cn, focusRing } from './cn'
import { ToastContext, type ToastInput, type ToastTone } from './toastContext'

type ToastItem = ToastInput & { id: number }

const AUTO_DISMISS_MS = 5000

const tones: Record<ToastTone, { icon: ReactNode; className: string }> = {
  info: { icon: <Info size={18} />, className: 'text-info' },
  success: { icon: <CheckCircle2 size={18} />, className: 'text-risk-low' },
  danger: { icon: <AlertTriangle size={18} />, className: 'text-danger' },
}

/** Wrap the app once; then call useToast() anywhere inside. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id))
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const show = useCallback(
    (toast: ToastInput) => {
      const id = nextId.current++
      setToasts((list) => [...list.slice(-3), { ...toast, id }]) // keep at most 4
      timers.current.set(id, window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS))
    },
    [dismiss]
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* aria-live: screen readers announce new toasts without moving focus. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto"
      >
        {toasts.map((toast) => {
          const tone = tones[toast.tone ?? 'info']
          return (
            <div
              key={toast.id}
              role={toast.tone === 'danger' ? 'alert' : 'status'}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-line-strong bg-surface-2 p-4 text-fg shadow-overlay animate-toast-in"
            >
              <span aria-hidden="true" className={cn('mt-0.5', tone.className)}>
                {tone.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-base font-medium">{toast.title}</p>
                {toast.description && <p className="m-0 mt-1 text-sm text-fg-2">{toast.description}</p>}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
                className={cn(
                  'inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-fg-3 hover:text-fg',
                  focusRing
                )}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
