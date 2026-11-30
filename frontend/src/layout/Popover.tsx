import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn, focusRing } from '../ui'

/**
 * A button that opens a small panel below it.
 * Closes on: clicking outside, pressing Esc (focus returns to the button).
 */
export function Popover({
  label,
  trigger,
  children,
  align = 'right',
  panelClassName,
}: {
  /** Accessible name of the button (icon-only buttons need one). */
  label: string
  trigger: ReactNode
  children: ReactNode
  align?: 'left' | 'right'
  panelClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'relative inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-transparent px-2 text-fg-2',
          'transition-colors duration-(--duration-fast) hover:bg-surface-2 hover:text-fg',
          open && 'bg-surface-2 text-fg',
          focusRing
        )}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={panelId}
          className={cn(
            'absolute top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-line-strong bg-surface-2 p-4 text-fg shadow-overlay animate-modal-in',
            align === 'right' ? 'right-0' : 'left-0',
            panelClassName
          )}
        >
          {children}
        </div>
      )}
    </div>
  )
}
