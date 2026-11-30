import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Risk, Transaction } from '../types/domain'

type ApiTransaction = {
  transaction_id: string
  user_id?: string
  merchant: string
  amount: number
  currency?: string
  location: string
  timestamp: string
  risk_score?: number | null
  risk_level?: string | null
  risk_reasons?: string[] | null
}

/** The API returns at most 100 per page; the feed shows the latest 100. */
export const FEED_PAGE_SIZE = 100

function toTransaction(item: ApiTransaction): Transaction {
  const score = Number(item.risk_score ?? 0)

  const level = item.risk_level
    ? String(item.risk_level).toUpperCase()
    : score >= 75
      ? 'CRITICAL'
      : score >= 50
        ? 'HIGH'
        : score >= 25
          ? 'MEDIUM'
          : 'LOW'

  const risk: Risk =
    level === 'CRITICAL' ? 'Critical' :
    level === 'HIGH' ? 'High' :
    level === 'MEDIUM' ? 'Medium' :
    'Low'

  const date = new Date(item.timestamp)

  return {
    id: String(item.transaction_id),
    merchant: String(item.merchant),
    category: 'Uncategorized',
    amount: Number(item.amount),
    location: String(item.location),
    time: Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(),
    risk,
    score,
    timestamp: item.timestamp,
    reasons: Array.isArray(item.risk_reasons) ? item.risk_reasons : [],
    currency: item.currency ?? 'INR',
    account: item.user_id ? String(item.user_id) : undefined,
    source: 'live',
    sourceLabel: 'NIORYX database',
  }
}

/**
 * Loads the live transaction feed. The feed is public; when signed in,
 * the token is sent so the backend can apply account-specific rules.
 * If a sent token is rejected (401), `onSessionExpired` is called and the
 * feed reloads publicly once the caller clears the token.
 *
 * `pollMs`: refresh in the background every N ms while the tab is visible.
 */
export function useLiveTransactions(
  accessToken: string | null,
  onSessionExpired: () => void,
  { pollMs }: { pollMs?: number } = {}
) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const hasData = useRef(false)

  const sessionExpired = useEffectEvent(onSessionExpired)

  useEffect(() => {
    const controller = new AbortController()

    const loadTransactions = async () => {
      setLoading(true)
      // Keep showing the current data during a background refresh.
      if (!hasData.current) setError(null)

      try {
        const response = await fetch(
          `/api/v1/transactions?page=1&page_size=${FEED_PAGE_SIZE}`,
          {
            method: 'GET',
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
            signal: controller.signal,
          }
        )

        if (response.status === 401 && accessToken) {
          sessionExpired()
          setError(
            'Your session has expired. Showing the public live feed. Sign in again to use account features.'
          )
          setLoading(false)
          return
        }

        const payload = await response.json()

        if (!response.ok) {
          throw new Error(
            payload?.error?.message ||
            payload?.detail ||
            'Unable to load transactions.'
          )
        }

        if (!Array.isArray(payload.transactions)) {
          throw new Error(
            'The server returned an unexpected transaction response.'
          )
        }

        const rows = (payload.transactions as ApiTransaction[]).map(toTransaction)
        setTransactions(rows)
        setTotal(Number(payload.total_transactions ?? rows.length))
        setUpdatedAt(new Date())
        setError(null)
        hasData.current = rows.length > 0
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'An unexpected error occurred while loading transactions.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadTransactions()

    return () => controller.abort()
  }, [accessToken, refreshVersion])

  // Background refresh; skipped while the browser tab is hidden.
  useEffect(() => {
    if (!pollMs) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRefreshVersion(value => value + 1)
      }
    }, pollMs)
    return () => window.clearInterval(timer)
  }, [pollMs])

  return {
    transactions,
    /** Total rows in the database (the feed holds the latest FEED_PAGE_SIZE). */
    total,
    /** True while any request runs. */
    loading,
    /** True only for the first load, before any data exists. */
    initialLoading: loading && transactions.length === 0,
    error,
    updatedAt,
    clearError: () => setError(null),
    /** Reload unless a load is already running (the Refresh / Retry buttons). */
    refresh: () => {
      if (!loading) setRefreshVersion(value => value + 1)
    },
    /** Always reload (e.g. after a fraud screening changed the data). */
    reload: () => setRefreshVersion(value => value + 1),
  }
}
