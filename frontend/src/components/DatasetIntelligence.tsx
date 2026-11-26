import { useEffect, useMemo, useState } from "react"
import {
  Database,
  Upload,
  Search,
  RefreshCw,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react"
import datasetService, {
  type DatasetRecord,
  type DatasetTransactionsResponse,
} from "../services/datasetService"

export default function DatasetIntelligence() {
  const [datasets, setDatasets] = useState<DatasetRecord[]>([])
  const [selected, setSelected] = useState<string>("")
  const [records, setRecords] = useState<DatasetTransactionsResponse | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)

  const activeDataset = useMemo(
    () => datasets.find((item) => item.dataset_id === selected) ?? null,
    [datasets, selected]
  )

  async function loadDatasets() {
    setError("")
    const result = await datasetService.list()
    setDatasets(result)
    if (!selected && result.length > 0) setSelected(result[0].dataset_id)
  }

  useEffect(() => {
    loadDatasets().catch((err) =>
      setError(err instanceof Error ? err.message : "Unable to load datasets.")
    )
  }, [refreshKey])

  useEffect(() => {
    if (!selected) {
      setRecords(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError("")

    datasetService.transactions(selected, page, 50, search)
      .then((result) => {
        if (!cancelled) setRecords(result)
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Unable to load records.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [selected, page, search])

  async function handleUpload(file?: File) {
    if (!file) return

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a CSV file.")
      return
    }

    setUploading(true)
    setError("")
    setNotice("")

    try {
      const dataset = await datasetService.upload(file)
      setNotice(`${dataset.name} uploaded successfully.`)
      const updated = await datasetService.list()
      setDatasets(updated)
      setSelected(dataset.dataset_id)
      setPage(1)
      setSearch("")
      setSearchInput("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.")
    } finally {
      setUploading(false)
    }
  }

  function applySearch() {
    setPage(1)
    setSearch(searchInput.trim())
  }

  const columns = records?.transactions?.length
    ? Object.keys(records.transactions[0])
    : activeDataset?.columns ?? []

  return (
    <section className="dataset-workspace">
      <header className="dataset-heading">
        <div>
          <div className="dataset-eyebrow">
            <Database size={14} /> DATA INTELLIGENCE
          </div>
          <h1>Dataset Intelligence</h1>
          <p>
            Import, inspect and explore datasets independently from operational
            transaction records.
          </p>
        </div>

        <button
          className="dataset-refresh"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading || uploading}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      {error && (
        <div className="dataset-message dataset-error">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {notice && <div className="dataset-message dataset-success">{notice}</div>}

      <div className="dataset-upload-panel">
        <div className="dataset-upload-icon">
          <Upload size={22} />
        </div>
        <div className="dataset-upload-copy">
          <h3>Import a dataset</h3>
          <p>Upload a CSV file. Maximum size: 100 MB.</p>
        </div>
        <label className={`dataset-upload-button ${uploading ? "disabled" : ""}`}>
          <Upload size={16} />
          {uploading ? "Uploading..." : "Upload CSV"}
          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0]
              void handleUpload(file)
              event.currentTarget.value = ""
            }}
          />
        </label>
      </div>

      <div className="dataset-summary-grid">
        <div className="dataset-summary-card">
          <span>AVAILABLE DATASETS</span>
          <strong>{datasets.length}</strong>
        </div>
        <div className="dataset-summary-card">
          <span>SELECTED DATASET</span>
          <strong className="dataset-summary-name">
            {activeDataset?.name ?? "None"}
          </strong>
        </div>
        <div className="dataset-summary-card">
          <span>RECORDS</span>
          <strong>
            {activeDataset?.row_count ??
              activeDataset?.records ??
              records?.total ??
              "—"}
          </strong>
        </div>
        <div className="dataset-summary-card">
          <span>COLUMNS</span>
          <strong>{activeDataset?.column_count ?? activeDataset?.columns?.length ?? "—"}</strong>
        </div>
      </div>

      <div className="dataset-main-panel">
        <div className="dataset-panel-header">
          <div>
            <h2>Your datasets</h2>
            <p>Select a dataset to inspect its records.</p>
          </div>
        </div>

        {datasets.length === 0 ? (
          <div className="dataset-empty">
            <FileSpreadsheet size={30} />
            <h3>No datasets yet</h3>
            <p>Upload a CSV file to begin exploring your data.</p>
          </div>
        ) : (
          <div className="dataset-list">
            {datasets.map((item) => (
              <button
                key={item.dataset_id}
                className={`dataset-list-item ${
                  selected === item.dataset_id ? "selected" : ""
                }`}
                onClick={() => {
                  setSelected(item.dataset_id)
                  setPage(1)
                  setSearch("")
                  setSearchInput("")
                }}
              >
                <FileSpreadsheet size={19} />
                <div className="dataset-list-info">
                  <strong>{item.name}</strong>
                  <span>
                    {item.row_count ?? item.records ?? "—"} records
                    {item.column_count != null
                      ? ` · ${item.column_count} columns`
                      : ""}
                  </span>
                </div>
                <span className="dataset-status">{item.status ?? "available"}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {activeDataset && (
        <div className="dataset-main-panel dataset-explorer-panel">
          <div className="dataset-panel-header dataset-explorer-header">
            <div>
              <span className="dataset-eyebrow">RECORD EXPLORER</span>
              <h2>{activeDataset.name}</h2>
              <p>Search across the dataset's fields.</p>
            </div>
          </div>

          <div className="dataset-search-row">
            <div className="dataset-search-box">
              <Search size={17} />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") applySearch()
                }}
                placeholder="Search records..."
              />
            </div>
            <button className="dataset-search-button" onClick={applySearch}>
              Search
            </button>
          </div>

          <div className="dataset-table-wrap">
            {loading ? (
              <div className="dataset-loading">
                <RefreshCw size={18} className="dataset-spin" />
                Loading records...
              </div>
            ) : records?.transactions?.length ? (
              <table className="dataset-table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.transactions.map((row, index) => (
                    <tr key={`${page}-${index}`}>
                      {columns.map((column) => (
                        <td key={column}>{row[column] ?? "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="dataset-empty-records">
                {search
                  ? "No records match your search."
                  : "No records available."}
              </div>
            )}
          </div>

          <footer className="dataset-pagination">
            <span>
              {records
                ? `${records.total} matching records · Page ${records.page} of ${Math.max(records.total_pages, 1)}`
                : ""}
            </span>
            <div className="dataset-page-buttons">
              <button
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1 || loading}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                onClick={() =>
                  setPage((value) =>
                    Math.min(records?.total_pages ?? value, value + 1)
                  )
                }
                disabled={!records || page >= records.total_pages || loading}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </footer>
        </div>
      )}
    </section>
  )
}
