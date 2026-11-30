import { MoreHorizontal } from 'lucide-react'
import { cn, focusRing } from '../ui/cn'
import { navItems } from './navItems'
import type { NavCounts } from './Sidebar'

const itemClass =
  'relative flex min-h-14 flex-col items-center justify-center gap-1 border-0 bg-transparent px-1 text-xs cursor-pointer transition-colors duration-(--duration-fast)'

/**
 * Phone bottom bar (< 768px): the 4 most-used views + "More".
 * Thumb-friendly: each target is at least 56px tall.
 */
export function MobileNav({
  active,
  onNavigate,
  onMore,
  counts,
}: {
  active: string
  onNavigate: (page: string) => void
  onMore: () => void
  counts: NavCounts
}) {
  const primary = navItems.filter((item) => item.mobile)
  const activeIsPrimary = primary.some((item) => item.name === active)

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface-1/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {primary.map((item) => {
        const Icon = item.icon
        const selected = item.name === active
        const count = item.countKey ? counts[item.countKey] : undefined
        return (
          <button
            key={item.name}
            type="button"
            aria-current={selected ? 'page' : undefined}
            onClick={() => onNavigate(item.name)}
            className={cn(itemClass, selected ? 'text-signal' : 'text-fg-3 hover:text-fg-2', focusRing)}
          >
            {selected && (
              <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-signal shadow-glow-signal" />
            )}
            <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
            <span>{item.short ?? item.name}</span>
            {count !== undefined && count > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-2 rounded-sm bg-surface-3 px-1 font-mono text-[0.625rem] text-fg tabular-nums">
                {count}
                <span className="sr-only"> items</span>
              </span>
            )}
          </button>
        )
      })}
      <button
        type="button"
        onClick={onMore}
        aria-haspopup="dialog"
        className={cn(itemClass, !activeIsPrimary ? 'text-signal' : 'text-fg-3 hover:text-fg-2', focusRing)}
      >
        <MoreHorizontal size={20} aria-hidden="true" />
        <span>More</span>
      </button>
    </nav>
  )
}
