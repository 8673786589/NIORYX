
import type {
  Investigation,
  InvestigationCreate,
  InvestigationUpdate,
} from "../types/investigation";

const BASE_URL = "/api/v1/investigations";

async function investigationRequest<T>(
  endpoint: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ||
      payload?.detail ||
      "Investigation request failed."
    );
  }

  return payload as T;
}

export const investigationService = {
  getAll(accessToken: string): Promise<Investigation[]> {
    return investigationRequest("", accessToken);
  },

  getById(
    accessToken: string,
    investigationId: string
  ): Promise<Investigation> {
    return investigationRequest(
      `/${encodeURIComponent(investigationId)}`,
      accessToken
    );
  },

  create(
    accessToken: string,
    data: InvestigationCreate
  ): Promise<Investigation> {
    return investigationRequest("", accessToken, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  update(
    accessToken: string,
    investigationId: string,
    data: InvestigationUpdate
  ): Promise<Investigation> {
    return investigationRequest(
      `/${encodeURIComponent(investigationId)}`,
      accessToken,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      }
    );
  },

  delete(
    accessToken: string,
    investigationId: string
  ): Promise<void> {
    return investigationRequest(
      `/${encodeURIComponent(investigationId)}`,
      accessToken,
      { method: "DELETE" }
    );
  },
};

export default investigationService;
