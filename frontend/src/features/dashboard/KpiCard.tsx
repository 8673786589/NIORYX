import type { LucideIcon } from 'lucide-react'
import { useCountUp } from '../../hooks/useCountUp'
import { Card } from '../../ui'

/** A headline number that counts up when it changes. */
export function KpiCard({
  label,
  value,
  format,
  detail,
  icon: Icon,
  glow = 'none',
}: {
  label: string
  value: number
  format: (n: number) => string
  detail: string
  icon: LucideIcon
  glow?: 'none' | 'signal' | 'critical'
}) {
  const shown = useCountUp(value)

  return (
    <Card glow={glow} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-fg-2">{label}</span>
        <Icon size={16} aria-hidden="true" className={glow === 'critical' ? 'text-risk-critical' : 'text-fg-3'} />
      </div>
      {/* The animated digits are hidden from screen readers; they hear the final value. */}
      <p className="m-0 font-display text-3xl font-medium text-fg tabular-nums">
        <span aria-hidden="true">{format(shown)}</span>
        <span className="sr-only">{format(value)}</span>
      </p>
      <p className="m-0 text-xs text-fg-3">{detail}</p>
    </Card>
  )
}
