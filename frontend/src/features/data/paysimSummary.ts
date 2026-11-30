import { useEffect, useState } from 'react'
import type { Transaction } from '../../types/domain'
import { fromPaySim } from './dataSources'

/*
 * Totals for the WHOLE PaySim file (all 6,362,620 rows), added up once by
 * the backend (GET /api/v1/datasets/paysim/summary) and cached there.
 * The browser never downloads the 470 MB file, only these totals.
 */

type Row = Record<string, unknown>

export type PaySimSummary = {
  rows: number
  fraud: number
  /** Caught by the dataset's own simple rule (isFlaggedFraud). */
  flagged: number
  amount: number
  fraud_amount: number
  /** Transfers that took the sender's entire balance to zero. */
  emptied_accounts: number
  emptied_accounts_fraud: number
  /** Simulated hours covered (743 ≈ 31 days). */
  steps: number
  by_type: Array<{ type: string; count: number; amount: number; fraud: number; fraud_amount: number }>
  by_step: Array<{ step: number; count: number; amount: number; fraud: number }>
  by_hour: Array<{ hour: number; count: number; fraud: number }>
  amount_bands: Array<{ band: string; count: number; fraud: number }>
  top_fraud: Row[]
  latest: Row[]
}

export type PaySimView = PaySimSummary & {
  /** top_fraud / latest, converted to the app's Transaction shape. */
  topFraud: Transaction[]
  latestRows: Transaction[]
}

// One request per page load, shared by every component that asks.
let request: Promise<PaySimView> | null = null

function fetchSummary(): Promise<PaySimView> {
  request ??= fetch('/api/v1/datasets/paysim/summary')
    .then(async (res) => {
      if (!res.ok) throw new Error(`PaySim summary unavailable (HTTP ${res.status}).`)
      const body = (await res.json()) as { summary: PaySimSummary }
      const s = body.summary
      return {
        ...s,
        topFraud: s.top_fraud.map((r, i) => fromPaySim(r, `F${i + 1}`)),
        latestRows: s.latest.map((r, i) => fromPaySim(r, `L${i + 1}`)),
      }
    })
    .catch((e: unknown) => {
      request = null // allow a retry
      throw e
    })
  return request
}

export function usePaySimSummary() {
  const [state, setState] = useState<{ data: PaySimView | null; error: string | null }>({ data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchSummary()
      .then((data) => !cancelled && setState({ data, error: null }))
      .catch((e: unknown) => !cancelled && setState({ data: null, error: e instanceof Error ? e.message : 'PaySim summary unavailable.' }))
    return () => {
      cancelled = true
    }
  }, [attempt])

  return {
    ...state,
    loading: !state.data && !state.error,
    retry: () => {
      setState({ data: null, error: null })
      setAttempt((n) => n + 1)
    },
  }
}

/** 1,234,567,890 → "1.23B" (PaySim has no currency, so none is shown). */
export function compact(n: number) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(n)
}
