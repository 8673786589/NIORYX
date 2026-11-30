import { Activity, AlertTriangle, Bell, Check, ChevronDown, Clock3, Database, HelpCircle, LogIn, LogOut, Search, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NMark } from '../components/brand/NMark'
import { dataSources, sourceInfo, type DataSourceKey } from '../features/data/dataSources'
import { Button, DemoDataBadge, cn, focusRing } from '../ui'
import { Popover } from './Popover'

export type LiveStatus = {
  loading: boolean
  error: boolean
  count: number
  /** Which source the numbers come from. */
  source: DataSourceKey
}

/** Small chip that tells the truth about the data connection. */
function LiveStatusChip({ status }: { status: LiveStatus }) {
  const name = sourceInfo(status.source).label
  const { label, dot, text } = status.loading
    ? { label: 'Syncing', dot: 'bg-risk-medium', text: 'text-risk-medium' }
    : status.error
      ? { label: 'Offline', dot: 'bg-danger', text: 'text-danger' }
      : status.source === 'live'
        ? { label: `Live · ${status.count}`, dot: 'bg-signal shadow-glow-signal', text: 'text-signal' }
        : { label: `${name} · ${status.count}`, dot: 'bg-info', text: 'text-info' }

  return (
    <span
      role="status"
      className={cn(
        'hidden items-center gap-2 rounded-sm border border-line px-2.5 py-1 font-mono text-xs tracking-wide uppercase sm:inline-flex',
        text
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', dot, status.loading && 'animate-pulse')} />
      {label}
      <span className="sr-only">{status.error ? 'Data source unavailable' : 'transaction records loaded'}</span>
    </span>
  )
}

function Clock() {
  const [time, setTime] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <span className="hidden items-center gap-1.5 font-mono text-xs text-fg-3 tabular-nums xl:inline-flex">
      <Clock3 size={13} aria-hidden="true" />
      <time dateTime={time.toISOString()}>{time.toLocaleTimeString('en-GB')}</time>
    </span>
  )
}

const demoNotifications = [
  { icon: AlertTriangle, title: 'Critical signal detected', body: 'Illustrative transaction alert' },
  { icon: ShieldCheck, title: 'System integrity', body: 'Local preview environment active' },
  { icon: Activity, title: 'Intelligence update', body: 'Demonstration data refreshed' },
]

export function Topbar({
  page,
  onSearch,
  signedIn,
  onSignIn,
  onSignOut,
  liveStatus,
  onSourceChange,
  onHelp,
}: {
  page: string
  onSearch: () => void
  signedIn: boolean
  onSignIn: () => void
  onSignOut: () => void
  liveStatus: LiveStatus
  onSourceChange: (key: DataSourceKey) => void
  onHelp: () => void
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-ink/85 px-4 backdrop-blur-md md:px-6">
      {/* Phones: brand mark (the sidebar is hidden there). */}
      <div className="flex items-center gap-2 md:hidden">
        <NMark size={28} />
        <span className="font-display text-sm font-semibold tracking-[0.2em] text-fg">NIORYX</span>
      </div>

      {/* Tablet/desktop: where am I. */}
      <p className="m-0 hidden min-w-0 items-center gap-2 text-sm md:flex">
        <span className="font-mono text-xs tracking-widest text-fg-3">NIORYX</span>
        <span aria-hidden="true" className="text-fg-3">/</span>
        <span className="truncate font-medium text-fg">{page}</span>
      </p>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search (Ctrl+K)"
          className={cn(
            'inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-surface-1 px-2 text-fg-3',
            'transition-colors duration-(--duration-fast) hover:border-line-strong hover:text-fg-2 lg:w-64 lg:justify-start lg:px-3',
            focusRing
          )}
        >
          <Search size={16} aria-hidden="true" />
          <span className="hidden text-sm lg:inline">Search…</span>
          <kbd className="ml-auto hidden rounded-sm border border-line px-1.5 font-mono text-xs text-fg-3 lg:inline">Ctrl K</kbd>
        </button>

        {/* Data source: what every module shows. */}
        <Popover
          label={`Data source: ${sourceInfo(liveStatus.source).label}. Change data source`}
          trigger={
            <>
              <Database size={16} aria-hidden="true" />
              <span className="hidden text-sm md:inline">{sourceInfo(liveStatus.source).label}</span>
              <ChevronDown size={14} aria-hidden="true" className="hidden md:block" />
            </>
          }
        >
          {(close) => (
            <>
              <p className="m-0 mb-1 font-display text-md font-medium">Data source</p>
              <p className="m-0 mb-3 text-xs text-fg-3">Every module shows the source you pick here.</p>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {dataSources.map((s) => {
                  const active = s.key === liveStatus.source
                  return (
                    <li key={s.key}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onSourceChange(s.key)
                          close()
                        }}
                        className={cn(
                          'flex w-full cursor-pointer items-start gap-3 rounded-md border-0 p-2 text-left',
                          active ? 'bg-surface-3' : 'bg-transparent hover:bg-surface-3/60',
                          focusRing
                        )}
                      >
                        <span aria-hidden="true" className="mt-0.5 w-4 text-signal">{active && <Check size={16} />}</span>
                        <span className="min-w-0">
                          <span className="block text-sm text-fg">{s.label}</span>
                          <span className="block text-xs text-fg-3">{s.description}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Popover>

        <LiveStatusChip status={liveStatus} />
        <Clock />

        <button
          type="button"
          onClick={onHelp}
          aria-label="Keyboard shortcuts (?)"
          className={cn(
            'hidden h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-line bg-transparent text-fg-3 hover:bg-surface-2 hover:text-fg md:inline-flex',
            focusRing
          )}
        >
          <HelpCircle size={17} aria-hidden="true" />
        </button>

        <Popover
          label="Notifications"
          trigger={
            <>
              <Bell size={17} aria-hidden="true" />
              <span aria-hidden="true" className="absolute top-2 right-2 size-1.5 rounded-full bg-gold" />
            </>
          }
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="m-0 font-display text-md font-medium">Notifications</p>
            <DemoDataBadge />
          </div>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {demoNotifications.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3 rounded-md p-2">
                <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gold" />
                <div className="min-w-0">
                  <p className="m-0 text-sm text-fg">{title}</p>
                  <p className="m-0 text-xs text-fg-3">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Popover>

        {signedIn ? (
          <Button size="sm" variant="ghost" onClick={onSignOut} icon={<LogOut size={15} aria-hidden="true" />}>
            <span className="max-sm:sr-only">Sign out</span>
          </Button>
        ) : (
          <Button size="sm" variant="primary" onClick={onSignIn} icon={<LogIn size={15} aria-hidden="true" />}>
            <span className="max-sm:sr-only">Sign in</span>
          </Button>
        )}
      </div>
    </header>
  )
}
