import { useEffect, useEffectEvent, useState } from 'react'
import type { Risk, Transaction } from '../types/domain'

type ApiTransaction = {
  transaction_id: string
  merchant: string
  amount: number
  location: string
  timestamp: string
  risk_score?: number | null
  risk_level?: string | null
}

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
  }
}

/**
 * Loads the live transaction feed. The feed is public; when signed in,
 * the token is sent so the backend can apply account-specific rules.
 * If a sent token is rejected (401), `onSessionExpired` is called and the
 * feed reloads publicly once the caller clears the token.
 */
export function useLiveTransactions(
  accessToken: string | null,
  onSessionExpired: () => void
) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)

  const sessionExpired = useEffectEvent(onSessionExpired)

  useEffect(() => {
    const controller = new AbortController()

    const loadTransactions = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          '/api/v1/transactions?page=1&page_size=100',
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

        setTransactions(
          (payload.transactions as ApiTransaction[]).map(toTransaction)
        )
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

  return {
    transactions,
    loading,
    error,
    clearError: () => setError(null),
    /** Reload unless a load is already running (the Refresh / Retry buttons). */
    refresh: () => {
      if (!loading) setRefreshVersion(value => value + 1)
    },
    /** Always reload (e.g. after a fraud screening changed the data). */
    reload: () => setRefreshVersion(value => value + 1),
  }
}
