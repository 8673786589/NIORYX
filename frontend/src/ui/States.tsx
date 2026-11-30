import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { Button } from './Button'
import { cn } from './cn'

const box = 'flex flex-col items-center gap-3 rounded-lg border px-6 py-10 text-center'

/** Nothing to show yet (e.g. no transactions). Say why, and what to do. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn(box, 'border-dashed border-line-strong bg-transparent', className)}>
      <span aria-hidden="true" className="text-fg-3">
        {icon ?? <Inbox size={28} />}
      </span>
      <p className="m-0 font-display text-md font-medium text-fg">{title}</p>
      {description && <p className="m-0 max-w-md text-sm text-fg-3">{description}</p>}
      {action}
    </div>
  )
}

/** Something failed. Announced to screen readers immediately (role=alert). */
export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div role="alert" className={cn(box, 'border-danger/35 bg-danger/5', className)}>
      <AlertTriangle size={28} aria-hidden="true" className="text-danger" />
      <p className="m-0 font-display text-md font-medium text-fg">{title}</p>
      {message && <p className="m-0 max-w-md text-sm text-fg-2">{message}</p>}
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
