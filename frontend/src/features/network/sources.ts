import datasetService from '../../services/datasetService'
import type { Transaction } from '../../types/domain'
import type { EdgeInput, NodeKind } from './buildGraph'

/*
 * Where the network comes from. Every source is real data:
 * - live:    NIORYX database transactions (account -> merchant)
 * - banksim: BankSim network research dataset (customer -> merchant)
 * - paysim:  PaySim research dataset (account -> account/merchant)
 * Devices are NOT included: no device data exists in the backend yet.
 */

export type SourceKey = 'live' | 'banksim' | 'paysim'

export const sources: Array<{ key: SourceKey; label: string; description: string; kind: 'live' | 'research' }> = [
  { key: 'live', label: 'Live', description: 'Accounts → merchants from the NIORYX database', kind: 'live' },
  { key: 'banksim', label: 'BankSim', description: 'Customers → merchants · synthetic research dataset, fraud labels', kind: 'research' },
  { key: 'paysim', label: 'PaySim', description: 'Accounts → accounts · synthetic mobile-money dataset, fraud labels', kind: 'research' },
]

/** API page size limit for dataset rows. */
const PAGE_SIZE = 200

export function edgesFromLive(txs: Transaction[]): EdgeInput[] {
  return txs
    .filter((t) => t.account)
    .map((t) => ({
      id: t.id,
      source: `acct:${t.account}`,
      sourceKind: 'account' as const,
      target: `merch:${t.merchant}`,
      targetKind: 'merchant' as const,
      amount: t.amount,
      risk: t.risk,
      flagged: t.risk === 'High' || t.risk === 'Critical',
      label: t.location,
      tx: t,
    }))
}

// BankSim wraps values in single quotes: 'C1093826151' -> C1093826151
const clean = (value: unknown) => String(value ?? '').replace(/^'+|'+$/g, '').trim()
// In both datasets, ids starting with M are merchants; C are customers.
const kindOf = (id: string): NodeKind => (id.startsWith('M') ? 'merchant' : 'account')

function toEdge(row: Record<string, unknown>, key: 'banksim' | 'paysim', index: number): EdgeInput | null {
  const source = clean(key === 'banksim' ? row.Source : row.nameOrig)
  const target = clean(key === 'banksim' ? row.Target : row.nameDest)
  if (!source || !target) return null
  const fraud = clean(key === 'banksim' ? row.fraud : row.isFraud) === '1'
  return {
    id: `${key}-${index}`,
    source,
    sourceKind: kindOf(source),
    target,
    targetKind: kindOf(target),
    amount: Number(clean(key === 'banksim' ? row.Weight : row.amount)) || 0,
    // Datasets carry a ground-truth label, not a score: fraud or not.
    risk: fraud ? 'Critical' : 'Low',
    flagged: fraud,
    label: clean(key === 'banksim' ? row.typeTrans : row.type),
  }
}

/** Loads the first `pages` × 200 rows of a research dataset as edges. */
export async function loadDatasetEdges(key: 'banksim' | 'paysim', pages: number) {
  const datasetId = key === 'banksim' ? 'banksim_network' : 'paysim'
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) => datasetService.transactions(datasetId, i + 1, PAGE_SIZE))
  )
  const rows = results.flatMap((r) => r.transactions as Record<string, unknown>[])
  const edges = rows.map((row, i) => toEdge(row, key, i)).filter((e): e is EdgeInput => e !== null)
  return { edges, totalRows: results[0]?.total ?? rows.length }
}
