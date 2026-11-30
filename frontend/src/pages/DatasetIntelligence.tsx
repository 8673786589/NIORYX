
import { useEffect, useMemo, useState } from "react"
import {
  Database,
  Upload,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import datasetService from "../services/datasetService"
import { Button, Card, SkeletonText, cn, focusRing } from "../ui"
import type {
  DatasetRecord,
  DatasetTransactionsResponse,
} from "../services/datasetService"

type Row = Record<string, unknown>

// The backend may send a few alternative field names, so allow them here.
type Dataset = DatasetRecord & {
  filename?: string
  original_filename?: string
  rows?: number
  record_count?: number
}

type RecordsResponse = Partial<
  Omit<DatasetTransactionsResponse, "transactions">
> & {
  transactions?: Row[]
  pages?: number
  total_records?: number
  /** True when this server only holds a bundled sample of the dataset. */
  sample?: boolean
  /** Rows in the full dataset (may exceed what this server can page through). */
  dataset_total?: number
}

/**
 * Fraud label, whatever the dataset calls the column:
 * is_fraud / fraud (BankSim, uploads), isFraud (PaySim), Class (Credit Card).
 * BankSim wraps values in quotes ('1'), so those are stripped first.
 */
function isFraudRow(row: Row) {
  return ['is_fraud', 'fraud', 'isFraud', 'Class'].some((key) => {
    const value = row?.[key]
    return value === true || value === 1 || String(value ?? '').replace(/'/g, '') === '1'
  })
}

function errorMessage(e: unknown, fallback: string) {
  return (e instanceof Error && e.message) || fallback
}

function normalizeDatasetList(response: unknown): Dataset[] {
  const source = response as
    | Dataset[]
    | { datasets?: Dataset[]; items?: Dataset[] }
    | null
    | undefined

  const list: Dataset[] = Array.isArray(source)
    ? source
    : source?.datasets ?? source?.items ?? []

  // Remove duplicate entries with the same dataset identifier.
  const seen = new Set<string>()

  return list.filter((dataset) => {
    const id = String(dataset?.dataset_id ?? "")

    if (!id || seen.has(id)) return false

    seen.add(id)
    return true
  })
}

function DataCloud({
  rows,
  xKey,
  yKey,
  zKey,
}: {
  rows: Row[]
  xKey: string
  yKey: string
  zKey: string
}) {
  const numeric = (key: string) =>
    rows.map((r) => Number(r?.[key])).filter(Number.isFinite)

  const normalize = (values: number[], value: number) => {
    if (!values.length) return 0

    const min = Math.min(...values)
    const max = Math.max(...values)

    if (max === min) return 0

    return ((value - min) / (max - min)) * 5 - 2.5
  }

  const xv = numeric(xKey)
  const yv = numeric(yKey)
  const zv = numeric(zKey)

  return (
    <>
      {rows.map((row, i) => {
        const x = Number(row?.[xKey])
        const y = Number(row?.[yKey])
        const z = Number(row?.[zKey])

        if (![x, y, z].every(Number.isFinite)) return null

        const fraud = isFraudRow(row)

        return (
          <mesh
            key={i}
            position={[
              normalize(xv, x),
              normalize(yv, y),
              normalize(zv, z),
            ]}
          >
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial
              color={fraud ? "#ff6b78" : "#5ee6d8"}
              emissive={fraud ? "#ff2a3d" : "#0f5a54"}
              emissiveIntensity={0.35}
            />
          </mesh>
        )
      })}
    </>
  )
}

export default function DatasetIntelligence() {
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [selected, setSelected] = useState<string>("")
  const [records, setRecords] = useState<RecordsResponse | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  // The axis the user picked. The axis actually shown is worked out below,
  // so it always matches the numeric columns that are currently loaded.
  const [xChoice, setXKey] = useState("")
  const [yChoice, setYKey] = useState("")
  const [zChoice, setZKey] = useState("")

  const activeDataset = useMemo(
    () => datasets.find((d) => String(d.dataset_id) === selected),
    [datasets, selected]
  )

  useEffect(() => {
    let cancelled = false

    datasetService
      .list()
      .then((response) => {
        if (cancelled) return

        const list = normalizeDatasetList(response)
        setDatasets(list)

        // Keep the current selection if it still exists, else pick the first.
        setSelected((current) =>
          current && list.some((d) => String(d.dataset_id) === current)
            ? current
            : list.length
              ? String(list[0].dataset_id)
              : ""
        )
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorMessage(e, "Failed to load datasets"))
      })

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  // With no dataset selected there are no records to show.
  const activeRecords = selected ? records : null

  useEffect(() => {
    if (!selected) return

    let cancelled = false

    async function loadRecords() {
      setLoading(true)
      setError("")

      try {
        const response = await datasetService.transactions(
          selected,
          page,
          50,
          search
        )

        if (!cancelled) {
          setRecords(response)
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setRecords(null)
          setError(errorMessage(e, "Failed to load dataset records"))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadRecords()

    return () => {
      cancelled = true
    }
  }, [selected, page, search])

  // useMemo keeps the same array between renders, so the memos below
  // only recalculate when the records actually change.
  const rows = useMemo<Row[]>(
    () => activeRecords?.transactions ?? [],
    [activeRecords]
  )

  const columns = useMemo<string[]>(() => {
    if (rows.length) return Object.keys(rows[0])
    return activeDataset?.columns ?? []
  }, [rows, activeDataset])

  const numericColumns = useMemo(() => {
    return columns.filter((column: string) => {
      const values = rows
        .map((r) => Number(r?.[column]))
        .filter(Number.isFinite)

      return values.length > 0
    })
  }, [columns, rows])

  // Automatically choose different features for the 3D axes:
  // use the user's choice if it is still valid, otherwise a default.
  const pickAxis = (choice: string, index: number) =>
    numericColumns.includes(choice)
      ? choice
      : numericColumns[Math.min(index, numericColumns.length - 1)] ?? ""

  const xKey = pickAxis(xChoice, 0)
  const yKey = pickAxis(yChoice, 1)
  const zKey = pickAxis(zChoice, 2)

  const stats = useMemo(() => {
    const count = rows.length
    const numericCount = numericColumns.length
    let fraudCount = 0

    for (const row of rows) {
      if (isFraudRow(row)) fraudCount++
    }

    return {
      count,
      numericCount,
      columns: columns.length,
      fraudCount,
    }
  }, [rows, columns, numericColumns])

  async function handleUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Only CSV files are supported.")
      return
    }

    setUploading(true)
    setError("")
    setNotice("")

    try {
      await datasetService.upload(file)

      const response = await datasetService.list()
      const list = normalizeDatasetList(response)

      setDatasets(list)

      const uploaded = list.find(
        (d) =>
          d.filename === file.name ||
          d.name === file.name ||
          d.original_filename === file.name
      )

      if (uploaded) {
        setSelected(String(uploaded.dataset_id))
      } else if (list.length) {
        setSelected(String(list[0].dataset_id))
      }

      setPage(1)
      setSearch("")
      setSearchInput("")
      setRecords(null)
      setNotice("Dataset uploaded successfully.")
    } catch (e: unknown) {
      setError(errorMessage(e, "Dataset upload failed"))
    } finally {
      setUploading(false)
    }
  }

  function applySearch() {
    setSearch(searchInput.trim())
    setPage(1)
  }

  const totalPages = Math.max(
    1,
    Number(activeRecords?.total_pages ?? activeRecords?.pages ?? 1)
  )

  const totalRecords =
    activeDataset?.row_count ??
    activeDataset?.rows ??
    activeDataset?.record_count ??
    activeRecords?.dataset_total ??
    activeRecords?.total ??
    activeRecords?.total_records ??
    rows.length

  const fieldClass =
    'h-10 rounded-md border border-line-strong bg-surface-2 px-3 font-sans text-sm text-fg outline-none focus:border-signal focus:shadow-glow-signal'

  return (
    <section className="nx-ds flex flex-col gap-6 font-sans text-fg">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-display text-3xl font-semibold">Dataset Intelligence</h1>
          <p className="m-0 text-sm text-fg-3">Explore the built-in research datasets, or upload your own CSV (sign in required).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-gold px-3 text-sm font-medium text-on-accent hover:bg-gold-strong',
              'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal',
              uploading && 'cursor-wait opacity-60'
            )}
          >
            <Upload size={15} aria-hidden="true" />
            {uploading ? 'Uploading…' : 'Upload CSV'}
            <input
              type="file"
              accept=".csv"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleUpload(file)
                e.target.value = ""
              }}
            />
          </label>
          <Button size="sm" onClick={() => setRefreshKey((v) => v + 1)} disabled={loading} icon={<RefreshCw size={14} aria-hidden="true" />}>
            Refresh
          </Button>
        </div>
      </header>

      {error && (
        <p role="alert" className="m-0 flex items-center gap-2 rounded-md border border-danger/35 bg-danger/5 px-4 py-2 text-sm text-fg-2">
          <AlertCircle size={16} aria-hidden="true" className="shrink-0 text-danger" />
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="m-0 rounded-md border border-risk-low/35 bg-risk-low/5 px-4 py-2 text-sm text-fg-2">{notice}</p>
      )}

      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Datasets', datasets.length.toLocaleString('en-IN')],
          ['Total records', Number(totalRecords).toLocaleString('en-IN')],
          ['Visible records', stats.count.toLocaleString('en-IN')],
          ['Numeric features', stats.numericCount.toLocaleString('en-IN')],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-surface-1 px-4 py-3">
            <dt className="text-xs text-fg-3">{label}</dt>
            <dd className="m-0 font-display text-xl text-fg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <Card title="Available datasets" subtitle="Built-in research datasets first, then your uploads">
        {datasets.length === 0 ? (
          <p className="m-0 text-sm text-fg-3">No datasets available. Upload a CSV to begin.</p>
        ) : (
          <div role="group" aria-label="Choose a dataset" className="flex flex-wrap gap-2">
            {datasets.map((d) => {
              const active = String(d.dataset_id) === selected
              return (
                <button
                  type="button"
                  key={d.dataset_id}
                  aria-pressed={active}
                  onClick={() => {
                    setSelected(String(d.dataset_id))
                    setPage(1)
                    setRecords(null)
                  }}
                  className={cn(
                    'inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm',
                    active ? 'border-signal/50 bg-surface-3 text-fg' : 'border-line bg-surface-2 text-fg-2 hover:text-fg',
                    focusRing
                  )}
                >
                  <Database size={15} aria-hidden="true" className={active ? 'text-signal' : 'text-fg-3'} />
                  {d.name ?? d.filename ?? `Dataset ${d.dataset_id}`}
                </button>
              )
            })}
          </div>
        )}
      </Card>

      <Card
        title="Dataset explorer"
        subtitle={activeDataset ? `${activeDataset.name ?? activeDataset.dataset_id} · page ${page} of ${totalPages}` : 'Choose a dataset above'}
        actions={
          <form
            role="search"
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              applySearch()
            }}
          >
            <label className="relative">
              <span className="sr-only">Search records</span>
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3" />
              <input value={searchInput} placeholder="Search records…" onChange={(e) => setSearchInput(e.target.value)} className={cn(fieldClass, 'w-56 pl-9')} />
            </label>
            <Button size="sm" type="submit">Search</Button>
          </form>
        }
      >
        {activeRecords?.sample && (
          <p className="m-0 mb-3 rounded-md border border-info/30 bg-info/5 px-3 py-2 text-xs text-fg-2">
            This server holds a {Number(activeRecords.total ?? 0).toLocaleString('en-IN')}-row sample of the{' '}
            {Number(activeRecords.dataset_total ?? 0).toLocaleString('en-IN')}-row dataset. Totals on Overview use the full file.
          </p>
        )}
        {loading && <SkeletonText lines={4} label="Loading records" />}
        {!loading && (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full border-collapse text-left text-sm text-fg-2">
              <caption className="sr-only">Dataset records</caption>
              <thead className="bg-surface-2">
                <tr>
                  {columns.map((column: string) => (
                    <th key={column} scope="col" className="px-3 py-2.5 font-mono text-xs font-medium whitespace-nowrap text-fg-3">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="hover:bg-surface-3/60">
                    {columns.map((column: string) => (
                      <td key={column} className="border-t border-line px-3 py-2 font-mono text-xs whitespace-nowrap">
                        {row?.[column] == null
                          ? "—"
                          : typeof row[column] === "object"
                            ? JSON.stringify(row[column])
                            : String(row[column])}
                      </td>
                    ))}
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={Math.max(columns.length, 1)} className="px-3 py-6 text-center text-fg-3">No records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-3 text-sm text-fg-3">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} icon={<ChevronLeft size={14} aria-hidden="true" />}>
              Previous
            </Button>
            <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              Next <ChevronRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </nav>
      </Card>

      <Card
        title="3D data intelligence"
        subtitle="Each point is one record from the loaded page. Red points are labelled fraud."
      >
        {numericColumns.length >= 1 && rows.length > 0 ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              {([
                ['X axis', xKey, setXKey],
                ['Y axis', yKey, setYKey],
                ['Z axis', zKey, setZKey],
              ] as const).map(([label, value, set]) => (
                <label key={label} className="flex flex-col gap-1 text-xs text-fg-3">
                  {label}
                  <select value={value} onChange={(e) => set(e.target.value)} className={fieldClass}>
                    {numericColumns.map((c: string) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <div className="h-[420px] overflow-hidden rounded-lg border border-line bg-ink" role="img" aria-label={`3D scatter of ${rows.length} records on ${xKey}, ${yKey} and ${zKey}. Drag to rotate, scroll to zoom.`}>
              <Canvas camera={{ position: [7, 7, 7], fov: 50 }}>
                <ambientLight intensity={1.4} />
                <directionalLight position={[5, 5, 5]} intensity={2} />
                <gridHelper args={[10, 10, '#2a3340', '#18202a']} />
                <axesHelper args={[3]} />
                <DataCloud rows={rows} xKey={xKey} yKey={yKey} zKey={zKey} />
                <OrbitControls />
              </Canvas>
            </div>

            <p className="m-0 flex flex-wrap gap-4 text-xs text-fg-3">
              <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full bg-signal" />Record</span>
              <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full bg-risk-critical" />Labelled fraud</span>
              <span>{rows.length} records plotted · drag to rotate · scroll to zoom</span>
            </p>
          </div>
        ) : (
          <p className="m-0 text-sm text-fg-3">At least one numeric column is needed to draw the 3D view.</p>
        )}
        <p className="m-0 mt-4 text-xs text-fg-3">
          The 3D view and table show the loaded page only, not the whole dataset. Use the page buttons to explore more rows.
        </p>
      </Card>
    </section>
  )
}
