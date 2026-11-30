export type Risk = 'Low' | 'Medium' | 'High' | 'Critical'


export type Transaction = {
  id: string
  merchant: string
  category: string
  amount: number
  location: string
  time: string
  risk: Risk
  score: number
  /** Raw ISO timestamp from the API (used for trends and the heatmap). */
  timestamp?: string
  /** Why the risk engine scored it this way. */
  reasons?: string[]
  currency?: string
  /** Account that made the payment (API user_id). */
  account?: string
  /** 'live' = NIORYX database; 'dataset' = built-in research dataset row. */
  source?: 'live' | 'dataset'
  /** Human name of the source, e.g. "PaySim research dataset". */
  sourceLabel?: string
}

/* ---------------- TRANSACTION DETAIL DRAWER ---------------- */

export type FraudAuditRecord = {
  audit_id: string
  transaction_id: string
  user_id: string
  risk_score: number
  risk_level: string
  reasons: string[]
  risk_factors: Record<string, unknown>[] | unknown[]
  engine_version: string
  analyzed_at: string
}

export type FraudAuditListResponse = {
  total: number
  audits: FraudAuditRecord[]
}

export type FraudScreenResult = {
  transaction_id: string
  risk_score: number
  risk_level: string
  reasons: string[]
  risk_factors: Record<string, unknown> | unknown[]
  engine_version: string
  disclaimer?: string
  analyzed_at?: string
  audit_id?: string
}
