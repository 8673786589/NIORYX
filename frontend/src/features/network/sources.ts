import type { Transaction } from '../../types/domain'
import type { EdgeInput, NodeKind } from './buildGraph'

/*
 * Turns transactions (from any data source) into network edges:
 * payer account -> counterparty. Rows without an account (e.g. the
 * anonymised Credit Card dataset) cannot be drawn and are skipped.
 * Devices are NOT included: no device data exists in the backend yet.
 */

// In the research datasets, ids starting with M are merchants.
const kindOf = (id: string): NodeKind => (id.startsWith('M') ? 'merchant' : 'account')

export function edgesFromTransactions(txs: Transaction[]): EdgeInput[] {
  return txs
    .filter((t) => t.account && t.merchant)
    .map((t) => {
      const live = t.source !== 'dataset'
      return {
        id: t.id,
        source: live ? `acct:${t.account}` : t.account!,
        sourceKind: 'account' as const,
        target: live ? `merch:${t.merchant}` : t.merchant,
        targetKind: live ? ('merchant' as const) : kindOf(t.merchant),
        amount: t.amount,
        risk: t.risk,
        flagged: t.risk === 'High' || t.risk === 'Critical',
        label: t.category,
        tx: t,
      }
    })
}
