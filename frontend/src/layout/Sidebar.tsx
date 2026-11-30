import { LockKeyhole, Eye } from 'lucide-react'
import { NMark } from '../components/brand/NMark'
import { cn, focusRing } from '../ui/cn'
import { navGroups, navItems, type NavCountKey } from './navItems'

export type NavCounts = Partial<Record<NavCountKey, number>>

/**
 * The full list of pages, grouped. Used by the desktop sidebar and the
 * phone "More" drawer. `compact` = icon-only rail (tablet width).
 */
export function NavList({
  active,
  onNavigate,
  counts,
  compact = false,
}: {
  active: string
  onNavigate: (page: string) => void
  counts: NavCounts
  compact?: boolean
}) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {navGroups.map((group) => (
        <div key={group} className="flex flex-col gap-0.5">
          <span
            className={cn(
              'px-3 pb-1 font-mono text-xs tracking-widest text-fg-3',
              compact && 'sr-only'
            )}
          >
            {group}
          </span>

          {navItems
            .filter((item) => item.group === group)
            .map((item) => {
              const Icon = item.icon
              const selected = active === item.name
              const count = item.countKey ? counts[item.countKey] : undefined

              return (
                <button
                  key={item.name}
                  type="button"
                  aria-current={selected ? 'page' : undefined}
                  // In the icon-only rail, the label shows as a tooltip.
                  title={compact ? item.name : undefined}
                  onClick={() => onNavigate(item.name)}
                  className={cn(
                    'group relative flex h-10 w-full cursor-pointer items-center gap-3 rounded-md border-0 px-3 text-left text-base',
                    'transition-colors duration-(--duration-fast)',
                    compact && 'justify-center px-0',
                    selected
                      ? 'bg-surface-3 text-fg'
                      : 'bg-transparent text-fg-2 hover:bg-surface-2 hover:text-fg',
                    focusRing
                  )}
                >
                  {/* Thin neon marker on the active page. */}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-signal shadow-glow-signal"
                    />
                  )}
                  <Icon
                    size={18}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    className={selected ? 'text-signal' : 'text-fg-3 group-hover:text-fg-2'}
                  />
                  <span className={cn('min-w-0 flex-1 truncate', compact && 'sr-only')}>{item.name}</span>
                  {count !== undefined && count > 0 && (
                    <span
                      className={cn(
                        'rounded-sm bg-surface-2 px-1.5 font-mono text-xs text-fg-2 tabular-nums',
                        compact && 'absolute top-0.5 right-1 px-1 text-[0.625rem]'
                      )}
                    >
                      {count}
                      <span className="sr-only"> items</span>
                    </span>
                  )}
                </button>
              )
            })}
        </div>
      ))}
    </nav>
  )
}

/**
 * Desktop/tablet sidebar. Hidden on phones (they use the bottom bar).
 * md (768px+): 72px icon rail · lg (1024px+): full 256px sidebar.
 */
export function Sidebar({
  active,
  onNavigate,
  counts,
  signedIn,
}: {
  active: string
  onNavigate: (page: string) => void
  counts: NavCounts
  signedIn: boolean
}) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r border-line bg-surface-1/70 md:flex lg:w-64">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4 max-lg:justify-center max-lg:px-0">
        <NMark size={34} />
        <div className="hidden min-w-0 flex-col lg:flex">
          <span className="font-display text-md font-semibold tracking-[0.2em] text-fg">NIORYX</span>
          <span className="font-mono text-xs tracking-wider text-fg-3">AVYRNEX LABS · 001</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 max-lg:px-2">
        {/* Two versions: icon rail on tablet, full list on desktop. */}
        <div className="lg:hidden">
          <NavList active={active} onNavigate={onNavigate} counts={counts} compact />
        </div>
        <div className="hidden lg:block">
          <NavList active={active} onNavigate={onNavigate} counts={counts} />
        </div>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <div
          className="flex items-center gap-3 rounded-md bg-surface-2 p-3 max-lg:justify-center max-lg:p-2"
          title={signedIn ? 'Operator session' : 'Public view (read-only)'}
        >
          <span aria-hidden="true" className={signedIn ? 'text-risk-low' : 'text-fg-3'}>
            {signedIn ? <LockKeyhole size={16} /> : <Eye size={16} />}
          </span>
          <div className="hidden min-w-0 lg:block">
            <p className="m-0 text-sm font-medium text-fg">{signedIn ? 'Operator session' : 'Public view'}</p>
            <p className="m-0 text-xs text-fg-3">{signedIn ? 'Signed in' : 'Read-only access'}</p>
          </div>
        </div>
        <p className="m-0 mt-3 hidden px-1 font-mono text-xs text-fg-3 lg:block">
          Created by Vinay Konda Reddy · Build 001.0.0
        </p>
      </div>
    </aside>
  )
}
