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
}

/* ---------------- TRANSACTION DETAIL DRAWER ---------------- */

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
