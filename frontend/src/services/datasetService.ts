export interface DatasetRecord {
  dataset_id: string
  name: string
  source?: string
  status?: string
  owner_id?: string
  row_count?: number
  records?: number
  column_count?: number
  columns?: string[]
  uploaded_at?: string
  file_size_bytes?: number
}

export interface DatasetTransactionsResponse {
  success: boolean
  dataset_id: string
  dataset_name: string
  page: number
  page_size: number
  total: number
  total_pages: number
  transactions: Record<string, string>[]
}

const BASE = "/api/v1/datasets"

function token(): string | null {
  return sessionStorage.getItem("nioryx_access_token")
}

// Reading built-in datasets is public; a token is sent only when signed in
// (so your own uploaded datasets are included). Set requireAuth for actions
// that need an account, such as uploading.
async function request<T>(
  url: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers = new Headers(options.headers)
  const accessToken = token()

  if (requireAuth && !accessToken) {
    throw new Error("Sign in to upload your own datasets.")
  }

  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`)
  headers.set("Accept", "application/json")

  const response = await fetch(url, { ...options, headers })
  const contentType = response.headers.get("content-type") || ""
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "")

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.error?.message ||
      "Dataset request failed."
    throw new Error(typeof message === "string" ? message : "Dataset request failed.")
  }

  return payload as T
}

export const datasetService = {
  async list(): Promise<DatasetRecord[]> {
    const result = await request<{ success: boolean; datasets: DatasetRecord[] }>(BASE)
    return result.datasets || []
  },

  async upload(file: File): Promise<DatasetRecord> {
    const form = new FormData()
    form.append("file", file)

    const result = await request<{ success: boolean; dataset: DatasetRecord }>(
      `${BASE}/upload`,
      { method: "POST", body: form },
      true
    )
    return result.dataset
  },

  async details(datasetId: string): Promise<DatasetRecord> {
    const result = await request<{ success: boolean; dataset: DatasetRecord }>(
      `${BASE}/${encodeURIComponent(datasetId)}/details`
    )
    return result.dataset
  },

  async transactions(
    datasetId: string,
    page = 1,
    pageSize = 50,
    search = ""
  ): Promise<DatasetTransactionsResponse> {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    })

    if (search.trim()) params.set("search", search.trim())

    return request<DatasetTransactionsResponse>(
      `${BASE}/${encodeURIComponent(datasetId)}/transactions?${params.toString()}`
    )
  },
}

export default datasetService
