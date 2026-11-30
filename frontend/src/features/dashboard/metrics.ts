import type { Risk, Transaction } from '../../types/domain'

/*
 * Pure functions that turn the live transaction feed into dashboard
 * numbers. No fetching, no React: data in, numbers out.
 */

const DAY = 24 * 60 * 60 * 1000

export type RangeKey = '24h' | '7d' | '30d' | 'all'

export const ranges: Array<{ key: RangeKey; label: string; ms: number | null }> = [
  { key: '24h', label: '24h', ms: DAY },
  { key: '7d', label: '7 days', ms: 7 * DAY },
  { key: '30d', label: '30 days', ms: 30 * DAY },
  { key: 'all', label: 'All', ms: null },
]

export const riskLevels: Risk[] = ['Low', 'Medium', 'High', 'Critical']

export const timeOf = (t: Transaction) => (t.timestamp ? Date.parse(t.timestamp) : Number.NaN)

/** "Flagged" = High or Critical risk. */
export const isFlagged = (t: Transaction) => t.risk === 'High' || t.risk === 'Critical'

export function filterByRange(txs: Transaction[], range: RangeKey, now = Date.now()) {
  const ms = ranges.find((r) => r.key === range)?.ms
  if (!ms) return txs
  return txs.filter((t) => {
    const time = timeOf(t)
    return Number.isFinite(time) && time >= now - ms && time <= now + DAY
  })
}

export function kpis(txs: Transaction[]) {
  const flagged = txs.filter(isFlagged)
  const volume = txs.reduce((sum, t) => sum + t.amount, 0)
  return {
    count: txs.length,
    flagged: flagged.length,
    flaggedShare: txs.length ? flagged.length / txs.length : 0,
    avgScore: txs.length ? txs.reduce((sum, t) => sum + t.score, 0) / txs.length : 0,
    volume,
    flaggedVolume: flagged.reduce((sum, t) => sum + t.amount, 0),
  }
}

export function riskMix(txs: Transaction[]): Record<Risk, number> {
  const mix: Record<Risk, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 }
  for (const t of txs) mix[t.risk]++
  return mix
}

const startOfDay = (time: number) => {
  const d = new Date(time)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export type TrendPoint = { day: number; label: string; total: number; flagged: number }

const HOUR = 60 * 60 * 1000
const startOfHour = (time: number) => Math.floor(time / HOUR) * HOUR

/** Latest timestamp in the data (anchor for simulated dataset timelines). */
export function latestTime(txs: Transaction[]) {
  const times = txs.map(timeOf).filter(Number.isFinite)
  return times.length ? Math.max(...times) : Date.now()
}

/** Hourly points, used when all data falls within about a day. */
function hourlyTrend(txs: Transaction[], start: number, end: number): TrendPoint[] {
  const points = new Map<number, TrendPoint>()
  const format = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
  for (let t = startOfHour(start); t <= end; t += HOUR) {
    points.set(t, { day: t, label: format.format(t), total: 0, flagged: 0 })
  }
  for (const tx of txs) {
    const time = timeOf(tx)
    const point = Number.isFinite(time) ? points.get(startOfHour(time)) : undefined
    if (!point) continue
    point.total++
    if (isFlagged(tx)) point.flagged++
  }
  return [...points.values()]
}

/**
 * One point per calendar day (local time), including empty days, max 90.
 * If everything falls within ~a day, switches to hourly points.
 */
export function dailyTrend(txs: Transaction[], range: RangeKey, now = Date.now()): TrendPoint[] {
  const times = txs.map(timeOf).filter(Number.isFinite)
  const ms = ranges.find((r) => r.key === range)?.ms
  const rawEnd = ms ? now : times.length ? Math.max(...times) : now
  const rawStart = ms ? now - ms : times.length ? Math.min(...times) : now
  if (rawEnd - rawStart <= 1.5 * DAY) return hourlyTrend(txs, rawStart, rawEnd)

  const end = startOfDay(rawEnd)
  let start = startOfDay(rawStart)
  if ((end - start) / DAY > 89) start = end - 89 * DAY

  const points = new Map<number, TrendPoint>()
  const format = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
  // Step by calendar day (setDate handles daylight-saving changes).
  for (const d = new Date(start); d.getTime() <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getTime()
    points.set(day, { day, label: format.format(day), total: 0, flagged: 0 })
  }

  for (const t of txs) {
    const time = timeOf(t)
    if (!Number.isFinite(time)) continue
    const point = points.get(startOfDay(time))
    if (!point) continue
    point.total++
    if (isFlagged(t)) point.flagged++
  }

  return [...points.values()]
}

/**
 * For research datasets (whose simulated time barely changes in a sample):
 * split rows in their dataset order into equal batches.
 */
export function batchTrend(txs: Transaction[], batches = 20): TrendPoint[] {
  if (!txs.length) return []
  const size = Math.ceil(txs.length / batches)
  const points: TrendPoint[] = []
  for (let i = 0; i < txs.length; i += size) {
    const slice = txs.slice(i, i + size)
    points.push({
      day: i,
      label: `Rows ${i + 1}–${i + slice.length}`,
      total: slice.length,
      flagged: slice.filter(isFlagged).length,
    })
  }
  return points
}

export type BreakdownRow = { key: string; count: number; flagged: number; rate: number }

/** Count and fraud rate per group (e.g. payment type or category). */
export function breakdown(txs: Transaction[], groupOf: (t: Transaction) => string): BreakdownRow[] {
  const groups = new Map<string, BreakdownRow>()
  for (const t of txs) {
    const key = groupOf(t) || 'Unknown'
    const row = groups.get(key) ?? { key, count: 0, flagged: 0, rate: 0 }
    row.count++
    if (isFlagged(t)) row.flagged++
    groups.set(key, row)
  }
  return [...groups.values()]
    .map((r) => ({ ...r, rate: r.flagged / r.count }))
    .sort((a, b) => b.flagged - a.flagged || b.count - a.count)
}

/** Amount bands, for data without a category (Credit Card dataset). */
export function amountBand(amount: number) {
  if (amount < 10) return 'Under 10'
  if (amount < 100) return '10 – 100'
  if (amount < 1000) return '100 – 1,000'
  return '1,000 and over'
}

/**
 * How often each risk reason appears, and how many of those
 * transactions were flagged. Dataset label lines are left out.
 */
export function reasonFrequency(txs: Transaction[]) {
  const map = new Map<string, { reason: string; count: number; flagged: number }>()
  for (const t of txs) {
    for (const reason of t.reasons ?? []) {
      if (/^(Labelled fraud|Not labelled as fraud)/.test(reason)) continue
      const row = map.get(reason) ?? { reason, count: 0, flagged: 0 }
      row.count++
      if (isFlagged(t)) row.flagged++
      map.set(reason, row)
    }
  }
  return [...map.values()].sort((a, b) => b.flagged - a.flagged || b.count - a.count)
}

/** Risk scores in 10-point bands (0–9, 10–19 … 90–100). */
export function scoreHistogram(txs: Transaction[]) {
  const bins = Array.from({ length: 10 }, (_, i) => ({ from: i * 10, to: i === 9 ? 100 : i * 10 + 9, count: 0 }))
  for (const t of txs) bins[Math.min(9, Math.max(0, Math.floor(t.score / 10)))].count++
  return bins
}

export const heatDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const heatBuckets = ['00', '03', '06', '09', '12', '15', '18', '21'] // 3-hour blocks

export type HeatCell = { count: number; avgScore: number }

/** Weekday × 3-hour block: how many transactions, and their average risk. */
export function riskHeatmap(txs: Transaction[]) {
  const sums = heatDays.map(() => heatBuckets.map(() => ({ count: 0, score: 0 })))

  for (const t of txs) {
    const time = timeOf(t)
    if (!Number.isFinite(time)) continue
    const d = new Date(time)
    const row = (d.getDay() + 6) % 7 // Monday first
    const col = Math.floor(d.getHours() / 3)
    sums[row][col].count++
    sums[row][col].score += t.score
  }

  const cells: HeatCell[][] = sums.map((row) =>
    row.map(({ count, score }) => ({ count, avgScore: count ? score / count : 0 }))
  )
  const max = Math.max(1, ...cells.flat().map((c) => c.count))
  return { cells, max }
}

/** Same thresholds the transaction feed uses to name a level. */
export function levelForScore(score: number): Risk {
  return score >= 75 ? 'Critical' : score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low'
}

export function alertsFrom(txs: Transaction[], limit = 8) {
  return txs
    .filter(isFlagged)
    .sort((a, b) => (timeOf(b) || 0) - (timeOf(a) || 0))
    .slice(0, limit)
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(time: number, now = Date.now()) {
  if (!Number.isFinite(time)) return '—'
  const seconds = Math.round((time - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return relative.format(seconds, 'second')
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')
  return relative.format(Math.round(seconds / 86400), 'day')
}

export const inr = (amount: number, compact = false) => formatAmount(amount, 'INR', compact)

/**
 * Money in the row's own currency. Unknown currency (e.g. PaySim, which
 * has none) is shown as a plain number rather than guessing a symbol.
 */
export function formatAmount(amount: number, currency = 'INR', compact = false) {
  const known = /^[A-Z]{3}$/.test(currency)
  return new Intl.NumberFormat('en-IN', {
    style: known ? 'currency' : 'decimal',
    currency: known ? currency : undefined,
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? 'compact' : 'standard',
  }).format(amount)
}
