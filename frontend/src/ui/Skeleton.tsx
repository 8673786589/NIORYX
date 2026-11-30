import type { CSSProperties } from 'react'
import { cn } from './cn'

// Full class names written out, so Tailwind can find them in the source.
const radius = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
} as const

/**
 * Grey placeholder shown while data loads. It reserves the final size,
 * so the page doesn't jump ("layout shift") when the data arrives.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  rounded = 'md',
  className,
}: {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  rounded?: 'sm' | 'md' | 'lg' | 'full'
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      style={{ width, height }}
      className={cn(
        'block bg-[linear-gradient(90deg,var(--color-surface-2),var(--color-surface-3),var(--color-surface-2))] bg-size-[200%_100%] animate-shimmer',
        radius[rounded],
        className
      )}
    />
  )
}

/** Several text-like lines. Announces "Loading" to screen readers once. */
export function SkeletonText({ lines = 3, label = 'Loading' }: { lines?: number; label?: string }) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height={12} rounded="sm" />
      ))}
    </div>
  )
}
