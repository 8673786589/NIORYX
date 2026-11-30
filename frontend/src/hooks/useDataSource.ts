import { useEffect, useState } from 'react'
import { loadDataset, type DataSourceKey } from '../features/data/dataSources'
import type { Transaction } from '../types/domain'

const STORAGE_KEY = 'nioryx_data_source'
const keys: DataSourceKey[] = ['live', 'paysim', 'banksim', 'creditcard']

function savedSource(): DataSourceKey {
  try {
    const value = localStorage.getItem(STORAGE_KEY) as DataSourceKey | null
    // Default: PaySim, so a first visit opens on the full 6.36M-row dataset.
    return value && keys.includes(value) ? value : 'paysim'
  } catch {
    return 'paysim'
  }
}

type Loaded = { transactions: Transaction[]; total: number; loadedAt: Date }

/**
 * The data source every module shows (remembered in this browser).
 * Research datasets load once per session, then come from memory.
 */
export function useDataSource() {
  const [source, setSourceState] = useState<DataSourceKey>(savedSource)
  const [loaded, setLoaded] = useState<Partial<Record<DataSourceKey, Loaded>>>({})
  const [errors, setErrors] = useState<Partial<Record<DataSourceKey, string>>>({})
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (source === 'live' || loaded[source] || errors[source]) return
    let cancelled = false
    loadDataset(source)
      .then((result) => {
        if (!cancelled) setLoaded((all) => ({ ...all, [source]: { ...result, loadedAt: new Date() } }))
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setErrors((all) => ({ ...all, [source]: e instanceof Error ? e.message : 'Unable to load dataset.' }))
        }
      })
    return () => {
      cancelled = true
    }
  }, [source, loaded, errors, retry])

  const setSource = (key: DataSourceKey) => {
    setSourceState(key)
    try {
      localStorage.setItem(STORAGE_KEY, key)
    } catch {
      // Storage blocked (private mode): the choice just isn't remembered.
    }
  }

  const current = source === 'live' ? undefined : loaded[source]
  const error = source === 'live' ? null : errors[source] ?? null

  return {
    source,
    setSource,
    /** Dataset rows (undefined for live or while loading). */
    dataset: current,
    datasetLoading: source !== 'live' && !current && !error,
    datasetError: error,
    retryDataset: () => {
      setErrors((all) => ({ ...all, [source]: undefined }))
      setRetry((n) => n + 1)
    },
  }
}
