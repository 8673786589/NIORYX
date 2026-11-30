import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './cn'

type Glow = 'none' | 'signal' | 'gold' | 'critical'

const glows: Record<Glow, string> = {
  none: '',
  signal: 'shadow-glow-signal',
  gold: 'shadow-glow-gold',
  critical: 'shadow-glow-critical',
}

export type CardProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title?: ReactNode
  /** Small line under the title (e.g. "Updated 2 min ago"). */
  subtitle?: ReactNode
  /** Buttons or badges shown at the top right. */
  actions?: ReactNode
  /** Glow highlights key data. Use it on one or two cards per screen, not all. */
  glow?: Glow
  /** Frosted "glass" look: use sparingly, over busy backgrounds only. */
  glass?: boolean
}

export function Card({
  title,
  subtitle,
  actions,
  glow = 'none',
  glass = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <section
      className={cn(
        'rounded-lg border border-line p-5 text-fg',
        glass ? 'bg-surface-1/70 backdrop-blur-md' : 'bg-surface-1 shadow-card',
        glows[glow],
        className
      )}
      {...rest}
    >
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="m-0 font-display text-lg font-medium text-fg">{title}</h3>}
            {subtitle && <p className="m-0 mt-1 text-sm text-fg-3">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
