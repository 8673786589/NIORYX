
import type {
  Evidence,
  EvidenceUpload,
} from "../types/evidence";

const BASE_URL = "/api/v1/evidence";

async function evidenceRequest<T>(
  endpoint: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ||
      payload?.detail ||
      "Evidence request failed."
    );
  }

  return payload as T;
}

export const evidenceService = {
  getForInvestigation(
    accessToken: string,
    investigationId: string
  ): Promise<Evidence[]> {
    return evidenceRequest(
      `?investigation_id=${encodeURIComponent(investigationId)}`,
      accessToken
    );
  },

  getById(
    accessToken: string,
    evidenceId: string
  ): Promise<Evidence> {
    return evidenceRequest(
      `/${encodeURIComponent(evidenceId)}`,
      accessToken
    );
  },

  upload(
    accessToken: string,
    data: EvidenceUpload
  ): Promise<Evidence> {
    const formData = new FormData();

    formData.append("investigation_id", data.investigation_id);
    formData.append("title", data.title);
    formData.append("description", data.description);
    formData.append("evidence_type", data.evidence_type);
    formData.append("file", data.file);

    return evidenceRequest("", accessToken, {
      method: "POST",
      body: formData,
    });
  },

  delete(
    accessToken: string,
    evidenceId: string
  ): Promise<void> {
    return evidenceRequest(
      `/${encodeURIComponent(evidenceId)}`,
      accessToken,
      { method: "DELETE" }
    );
  },
};

export default evidenceService;
