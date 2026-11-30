import type { ReactNode } from 'react'
import type { Risk } from '../types/domain'
import { cn } from './cn'

type Tone = 'neutral' | 'info' | 'signal' | 'gold'

const tones: Record<Tone, string> = {
  neutral: 'text-fg-2 bg-surface-2 border-line-strong',
  info: 'text-info bg-info/10 border-info/30',
  signal: 'text-signal bg-signal/10 border-signal/30',
  gold: 'text-gold bg-gold/10 border-gold/30',
}

const base =
  'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide whitespace-nowrap'

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
}) {
  return <span className={cn(base, tones[tone], className)}>{children}</span>
}

const risks: Record<Risk, string> = {
  Low: 'text-risk-low bg-risk-low/10 border-risk-low/30',
  Medium: 'text-risk-medium bg-risk-medium/10 border-risk-medium/30',
  High: 'text-risk-high bg-risk-high/10 border-risk-high/35',
  Critical: 'text-risk-critical bg-risk-critical/12 border-risk-critical/45 shadow-glow-critical',
}

/** Risk level. The text label is always shown, so color is never the only cue. */
export function RiskBadge({ level, className }: { level: Risk; className?: string }) {
  return (
    <span className={cn(base, risks[level], className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {level}
      <span className="sr-only"> risk</span>
    </span>
  )
}

/** Required on any screen that shows demonstration (not live) data. */
export function DemoDataBadge({ className }: { className?: string }) {
  return (
    <span
      title="Demonstration data: not loaded from a live endpoint"
      className={cn(base, 'text-gold bg-gold/10 border-gold/40 border-dashed', className)}
    >
      Demo data
    </span>
  )
}
