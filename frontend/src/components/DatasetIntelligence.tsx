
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

        const fraud =
          row?.is_fraud === true ||
          row?.is_fraud === 1 ||
          row?.is_fraud === "1" ||
          row?.fraud === true ||
          row?.fraud === 1 ||
          row?.fraud === "1"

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
              color={fraud ? "#ff4545" : "#58a6ff"}
              emissive={fraud ? "#ff2525" : "#164c85"}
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
      if (
        row.is_fraud === true ||
        row.is_fraud === 1 ||
        row.is_fraud === "1" ||
        row.fraud === true ||
        row.fraud === 1 ||
        row.fraud === "1"
      ) {
        fraudCount++
      }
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
    activeRecords?.total ??
    activeRecords?.total_records ??
    rows.length

  return (
    <section className="dataset-workspace">
      <header className="dataset-main-panel">
        <div>
          <h2>Dataset Intelligence</h2>
          <p>Explore, analyze and visualize transaction datasets.</p>
        </div>

        <button
          className="dataset-refresh-button"
          type="button"
          onClick={() => setRefreshKey((v) => v + 1)}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="dataset-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {notice && <div className="dataset-notice">{notice}</div>}

      <div className="dataset-main-panel">
        <label className="dataset-upload-button">
          <Upload size={18} />
          {uploading ? "Uploading..." : "Upload CSV"}

          <input
            type="file"
            accept=".csv"
            hidden
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleUpload(file)
              e.target.value = ""
            }}
          />
        </label>
      </div>

      <div className="dataset-summary-grid">
        <div className="dataset-summary-card">
          <span>Datasets</span>
          <strong>{datasets.length}</strong>
        </div>

        <div className="dataset-summary-card">
          <span>Total Records</span>
          <strong>{Number(totalRecords).toLocaleString()}</strong>
        </div>

        <div className="dataset-summary-card">
          <span>Visible Records</span>
          <strong>{stats.count}</strong>
        </div>

        <div className="dataset-summary-card">
          <span>Numeric Features</span>
          <strong>{stats.numericCount}</strong>
        </div>
      </div>

      <div className="dataset-main-panel">
        <h3>Available Datasets</h3>

        <div className="dataset-list">
          {datasets.map((d) => (
            <button
              type="button"
              key={d.dataset_id}
              className={
                String(d.dataset_id) === selected
                  ? "dataset-list-item active"
                  : "dataset-list-item"
              }
              onClick={() => {
                setSelected(String(d.dataset_id))
                setPage(1)
                setRecords(null)
              }}
            >
              <Database size={18} />
              <span>
                {d.name ?? d.filename ?? `Dataset ${d.dataset_id}`}
              </span>
            </button>
          ))}

          {!datasets.length && (
            <p>No datasets available. Upload a CSV to begin.</p>
          )}
        </div>
      </div>

      <div className="dataset-main-panel">
        <div className="dataset-explorer-header">
          <h3>Dataset Explorer</h3>

          <div className="dataset-search">
            <Search size={16} />

            <input
              value={searchInput}
              placeholder="Search records..."
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applySearch()
              }}
            />

            <button type="button" onClick={applySearch}>
              Search
            </button>
          </div>
        </div>

        {loading && <p>Loading records...</p>}

        <div className="dataset-table-wrap">
          <table className="dataset-table">
            <thead>
              <tr>
                {columns.map((column: string) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {columns.map((column: string) => (
                    <td key={column}>
                      {row?.[column] == null
                        ? "—"
                        : typeof row[column] === "object"
                          ? JSON.stringify(row[column])
                          : String(row[column])}
                    </td>
                  ))}
                </tr>
              ))}

              {!rows.length && !loading && (
                <tr>
                  <td colSpan={Math.max(columns.length, 1)}>
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="dataset-pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="dataset-main-panel dataset-3d-panel">
        <div>
          <h3>3D Data Intelligence</h3>
          <p>
            Each plotted point represents a transaction record from the currently
            loaded page.
          </p>
        </div>

        {numericColumns.length >= 1 && rows.length > 0 ? (
          <>
            <div className="dataset-axis-controls">
              <label>
                X Axis
                <select value={xKey} onChange={(e) => setXKey(e.target.value)}>
                  {numericColumns.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Y Axis
                <select value={yKey} onChange={(e) => setYKey(e.target.value)}>
                  {numericColumns.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Z Axis
                <select value={zKey} onChange={(e) => setZKey(e.target.value)}>
                  {numericColumns.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="dataset-3d-canvas">
              <Canvas camera={{ position: [7, 7, 7], fov: 50 }}>
                <ambientLight intensity={1.4} />
                <directionalLight position={[5, 5, 5]} intensity={2} />
                <gridHelper args={[10, 10]} />
                <axesHelper args={[3]} />

                <DataCloud
                  rows={rows}
                  xKey={xKey}
                  yKey={yKey}
                  zKey={zKey}
                />

                <OrbitControls />
              </Canvas>
            </div>

            <div className="dataset-3d-legend">
              <span>● Each point = one visible transaction</span>
              <span>{rows.length} records plotted</span>
            </div>
          </>
        ) : (
          <p>
            At least one numeric feature is required to generate the
            visualization.
          </p>
        )}

        <div className="dataset-analysis-note">
          <strong>Analysis scope:</strong> This visualization currently analyzes
          the loaded page, not the entire dataset. Use pagination to explore
          additional records.
        </div>
      </div>
    </section>
  )
}
