import { useNow } from '../hooks/useNow'
import { AlertTriangle, Bell, Info, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { relativeTime } from '../features/dashboard/metrics'
import { Button } from '../ui'
import { Popover } from './Popover'

type ApiNotification = {
  notification_id: string
  transaction_id: string | null
  title: string
  message: string
  level: string
  is_read: boolean
  created_at: string
}

const REFRESH_MS = 60_000

/** The signed-in user's real notifications (GET /api/v1/notifications). */
function useNotifications(accessToken: string | null) {
  const [state, setState] = useState<{ token: string; items: ApiNotification[] | null; error: boolean } | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    const load = () =>
      fetch('/api/v1/notifications', { headers: { Authorization: `Bearer ${accessToken}` } })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((items) => !cancelled && setState({ token: accessToken, items: Array.isArray(items) ? items : [], error: false }))
        .catch(() => !cancelled && setState((s) => ({ token: accessToken, items: s?.token === accessToken ? s.items : null, error: true })))
    void load()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, REFRESH_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [accessToken, version])

  const current = state?.token === accessToken ? state : null

  const markAllRead = async () => {
    if (!accessToken) return
    await fetch('/api/v1/notifications/read-all', { method: 'PATCH', headers: { Authorization: `Bearer ${accessToken}` } }).catch(() => {})
    setVersion((v) => v + 1)
  }

  return { items: current?.items ?? null, error: current?.error ?? false, markAllRead }
}

const levelIcon = (level: string) =>
  level === 'CRITICAL' ? <ShieldAlert size={16} className="text-risk-critical" /> : level === 'WARNING' ? <AlertTriangle size={16} className="text-risk-medium" /> : <Info size={16} className="text-info" />

export function NotificationsPopover({ accessToken, onSignIn }: { accessToken: string | null; onSignIn: () => void }) {
  const { items, error, markAllRead } = useNotifications(accessToken)
  const unread = items?.filter((n) => !n.is_read).length ?? 0
  const now = useNow()

  return (
    <Popover
      label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      trigger={
        <>
          <Bell size={17} aria-hidden="true" />
          {unread > 0 && (
            <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-4 rounded-full bg-risk-critical px-1 font-mono text-[0.625rem] leading-4 text-on-accent">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </>
      }
    >
      {(close) => (
        <>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="m-0 font-display text-md font-medium">Notifications</p>
            {unread > 0 && (
              <Button size="sm" variant="ghost" onClick={() => void markAllRead()}>
                Mark all read
              </Button>
            )}
          </div>

          {!accessToken ? (
            <div className="flex flex-col items-start gap-3">
              <p className="m-0 text-sm text-fg-3">Notifications belong to your account. Sign in to see them.</p>
              <Button size="sm" onClick={() => { close(); onSignIn() }}>Sign in</Button>
            </div>
          ) : items === null ? (
            <p className="m-0 text-sm text-fg-3" role="status">{error ? 'Notifications could not be loaded.' : 'Loading…'}</p>
          ) : items.length === 0 ? (
            <p className="m-0 text-sm text-fg-3">You have no notifications.</p>
          ) : (
            <ul className="m-0 flex max-h-80 list-none flex-col gap-1 overflow-y-auto p-0">
              {items.slice(0, 20).map((n) => (
                <li key={n.notification_id} className={`flex gap-3 rounded-md p-2 ${n.is_read ? '' : 'bg-surface-3/60'}`}>
                  <span aria-hidden="true" className="mt-0.5 shrink-0">{levelIcon(n.level)}</span>
                  <div className="min-w-0">
                    <p className="m-0 text-sm text-fg">
                      {n.title}
                      {!n.is_read && <span className="sr-only"> (unread)</span>}
                    </p>
                    <p className="m-0 text-xs text-fg-3">{n.message}</p>
                    <p className="m-0 mt-0.5 font-mono text-[0.6875rem] text-fg-3">{relativeTime(Date.parse(n.created_at), now)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Popover>
  )
}
