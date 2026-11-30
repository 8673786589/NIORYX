import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn, focusRing } from './cn'

/*
 * Modal and Drawer are both built on the browser's native <dialog>.
 * showModal() gives us, for free: focus kept inside, Esc to close,
 * the page behind made non-interactive, and focus returned afterwards.
 */

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}

function useNativeDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return ref
}

function DialogShell({
  open,
  onClose,
  title,
  children,
  footer,
  className,
  bodyClassName,
}: DialogProps & { className: string; bodyClassName?: string }) {
  const ref = useNativeDialog(open)
  const titleId = useId()

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the dark backdrop lands on the <dialog> element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={cn(
        'border border-line-strong bg-surface-1 p-0 text-fg shadow-overlay',
        'backdrop:bg-ink/75 backdrop:backdrop-blur-sm',
        className
      )}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="m-0 font-display text-lg font-medium">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={cn(
              'inline-flex size-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-fg-2 hover:bg-surface-2 hover:text-fg',
              focusRing
            )}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className={cn('flex-1 overflow-y-auto px-5 py-4 text-fg-2', bodyClassName)}>
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  )
}

/** Centered dialog for confirmations and short forms. */
export function Modal(props: DialogProps) {
  return (
    <DialogShell
      {...props}
      className="m-auto w-[min(92vw,32rem)] max-h-[85dvh] rounded-xl open:animate-modal-in"
    />
  )
}

/** Side panel that slides in from the right (e.g. transaction details). */
export function Drawer(props: DialogProps) {
  return (
    <DialogShell
      {...props}
      className="my-0 mr-0 ml-auto h-dvh max-h-none w-[min(100vw,28rem)] max-w-none rounded-none border-y-0 border-r-0 open:animate-drawer-in"
    />
  )
}
