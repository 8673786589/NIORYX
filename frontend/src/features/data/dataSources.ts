import datasetService from '../../services/datasetService'
import type { Transaction } from '../../types/domain'

/*
 * Data sources every module can show:
 * - live: the NIORYX database (public feed, refreshed every 30s)
 * - paysim / banksim / creditcard: built-in research datasets
 *
 * Dataset rows are converted to the same Transaction shape as live data.
 * Their risk is the dataset's ground-truth fraud label (fraud = Critical,
 * otherwise Low); reasons are facts read from the row, nothing invented.
 * Timestamps are SIMULATED from each dataset's time column.
 */

export type DataSourceKey = 'live' | 'paysim' | 'banksim' | 'creditcard'

export type DataSourceInfo = {
  key: DataSourceKey
  label: string
  /** Long name shown in details. */
  name: string
  description: string
  datasetId?: string
}

export const dataSources: DataSourceInfo[] = [
  { key: 'live', label: 'Live', name: 'NIORYX database', description: 'Live transactions from the NIORYX database' },
  { key: 'paysim', label: 'PaySim', name: 'PaySim research dataset', description: 'Synthetic mobile-money transfers · fraud labels', datasetId: 'paysim' },
  { key: 'banksim', label: 'BankSim', name: 'BankSim research dataset', description: 'Synthetic bank card payments · fraud labels', datasetId: 'banksim' },
  { key: 'creditcard', label: 'Credit card', name: 'Credit Card Fraud dataset', description: 'Anonymised card transactions · fraud labels', datasetId: 'credit_card_fraud' },
]

export const sourceInfo = (key: DataSourceKey) => dataSources.find((s) => s.key === key)!

/** Rows loaded per dataset (5 API pages of 200). */
export const DATASET_ROWS = 1000
const PAGE_SIZE = 200

// Simulated timelines start here (datasets only have relative time).
const SIM_START = Date.UTC(2026, 0, 1)
const HOUR = 3_600_000

const clean = (v: unknown) => String(v ?? '').replace(/^'+|'+$/g, '').trim()
const num = (v: unknown) => Number(clean(v)) || 0
const iso = (ms: number) => new Date(ms).toISOString()
const money = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

type Row = Record<string, unknown>

export function fromPaySim(row: Row, n: number | string): Transaction {
  const fraud = clean(row.isFraud) === '1'
  const oldOrig = num(row.oldbalanceOrg)
  const newOrig = num(row.newbalanceOrig)
  const reasons = [fraud ? 'Labelled fraud in the PaySim dataset' : 'Not labelled as fraud', `Type: ${clean(row.type)}`]
  if (oldOrig > 0 && newOrig === 0) reasons.push(`Origin balance emptied (${money(oldOrig)} → 0)`)
  if (clean(row.isFlaggedFraud) === '1') reasons.push("Flagged by the dataset's own rule (large transfer)")
  return {
    id: `PS-${n}`,
    account: clean(row.nameOrig),
    merchant: clean(row.nameDest),
    category: clean(row.type),
    amount: num(row.amount),
    location: clean(row.type),
    timestamp: iso(SIM_START + num(row.step) * HOUR),
    time: `Step ${clean(row.step)} (hour)`,
    risk: fraud ? 'Critical' : 'Low',
    score: fraud ? 100 : 0,
    reasons,
    // PaySim amounts have no currency, so none is claimed.
    currency: '',
    source: 'dataset',
    sourceLabel: 'PaySim research dataset',
  }
}

function fromBankSim(row: Row, n: number): Transaction {
  const fraud = clean(row.fraud) === '1'
  const category = clean(row.category).replace(/^es_/, '')
  return {
    id: `BS-${n}`,
    account: clean(row.customer),
    merchant: clean(row.merchant),
    category,
    amount: num(row.amount),
    location: `Zip ${clean(row.zipcodeOri)}`,
    timestamp: iso(SIM_START + num(row.step) * 24 * HOUR),
    time: `Day ${clean(row.step)}`,
    risk: fraud ? 'Critical' : 'Low',
    score: fraud ? 100 : 0,
    reasons: [fraud ? 'Labelled fraud in the BankSim dataset' : 'Not labelled as fraud', `Category: ${category}`],
    currency: 'EUR',
    source: 'dataset',
    sourceLabel: 'BankSim research dataset',
  }
}

function fromCreditCard(row: Row, n: number): Transaction {
  const fraud = clean(row.Class) === '1'
  const seconds = num(row.Time)
  return {
    id: `CC-${n}`,
    // No account or merchant: the dataset is anonymised (features V1–V28).
    merchant: 'Card payment (anonymised)',
    category: 'Card',
    amount: num(row.Amount),
    location: 'Anonymised',
    timestamp: iso(SIM_START + seconds * 1000),
    time: `+${Math.round(seconds / 60)} min`,
    risk: fraud ? 'Critical' : 'Low',
    score: fraud ? 100 : 0,
    reasons: [
      fraud ? 'Labelled fraud in the Credit Card dataset' : 'Not labelled as fraud',
      'Features V1–V28 are anonymised (PCA), so no merchant or account is known',
    ],
    currency: 'EUR',
    source: 'dataset',
    sourceLabel: 'Credit Card Fraud dataset',
  }
}

const converters = { paysim: fromPaySim, banksim: fromBankSim, creditcard: fromCreditCard }

/** Loads the first DATASET_ROWS rows of a research dataset as transactions. */
export async function loadDataset(key: Exclude<DataSourceKey, 'live'>) {
  const info = sourceInfo(key)
  const pages = DATASET_ROWS / PAGE_SIZE
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) => datasetService.transactions(info.datasetId!, i + 1, PAGE_SIZE))
  )
  const convert = converters[key]
  const transactions = results.flatMap((r, page) =>
    (r.transactions as Row[]).map((row, i) => convert(row, page * PAGE_SIZE + i + 1))
  )
  // dataset_total: full dataset size, even when the server only holds a sample.
  const first = results[0] as { total?: number; dataset_total?: number } | undefined
  return { transactions, total: first?.dataset_total ?? first?.total ?? transactions.length }
}
