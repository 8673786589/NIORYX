
import type {
  ApiErrorResponse,
  LoginRequest,
  LoginResponse,
  PaginatedTransactions,
  TransactionQuery,
  AuthenticatedUser,
  DatabaseHealth,
} from "../types/api";

const API_BASE_URL = "";

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  accessToken?: string
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the NIORYX server.",
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";

  let payload: unknown;

  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    payload = await response.text().catch(() => "");
  }

  if (!response.ok) {
    const errorPayload = payload as ApiErrorResponse | null;

    const message =
      errorPayload?.error?.message ||
      errorPayload?.detail ||
      "The request could not be completed.";

    throw new ApiError(
      message,
      response.status,
      errorPayload?.error?.code,
      errorPayload?.error?.details
    );
  }

  return payload as T;
}

export const api = {
  login(data: LoginRequest): Promise<LoginResponse> {
    return request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getCurrentUser(
    accessToken: string
  ): Promise<AuthenticatedUser> {
    return request<AuthenticatedUser>(
      "/auth/me",
      { method: "GET" },
      accessToken
    );
  },

  getTransactions(
    accessToken: string,
    query: TransactionQuery = {}
  ): Promise<PaginatedTransactions> {
    const params = new URLSearchParams();

    params.set("page", String(query.page ?? 1));
    params.set("page_size", String(query.page_size ?? 100));

    if (query.user_id) {
      params.set("user_id", query.user_id);
    }

    if (query.risk_level) {
      params.set("risk_level", query.risk_level);
    }

    return request<PaginatedTransactions>(
      `/api/v1/transactions?${params.toString()}`,
      { method: "GET" },
      accessToken
    );
  },

  getDatabaseHealth(
    accessToken?: string
  ): Promise<DatabaseHealth> {
    return request<DatabaseHealth>(
      "/api/v1/health/database",
      { method: "GET" },
      accessToken
    );
  },
};

export default api;
