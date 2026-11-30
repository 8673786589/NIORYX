import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from './cn'

/**
 * Table building blocks. The outer box scrolls sideways on small
 * screens, so wide tables never break the page layout.
 */
export function Table({
  caption,
  children,
  className,
}: {
  /** Describes the table for screen readers (visually hidden). */
  caption: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('overflow-x-auto rounded-lg border border-line bg-surface-1', className)}>
      <table className="w-full border-collapse text-left text-base text-fg-2">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-surface-2">{children}</thead>
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>
}

export function Tr({
  selected = false,
  className,
  ...rest
}: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn(
        'transition-colors duration-(--duration-fast)',
        'hover:bg-surface-3/60',
        selected && 'bg-surface-3',
        className
      )}
      {...rest}
    />
  )
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        'px-4 py-3 font-mono text-xs font-medium uppercase tracking-wider text-fg-3 whitespace-nowrap',
        className
      )}
      {...rest}
    />
  )
}

export function Td({
  numeric = false,
  className,
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        'border-t border-line px-4 py-3',
        // Numbers: monospace + right-aligned so digits line up in columns.
        numeric && 'text-right font-mono tabular-nums text-fg',
        className
      )}
      {...rest}
    />
  )
}
