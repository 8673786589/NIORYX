
export type InvestigationStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "UNDER_REVIEW"
  | "CLOSED";

export type InvestigationPriority =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL";

export interface Investigation {
  investigation_id: string;
  transaction_id: string;
  title: string;
  description: string;
  status: InvestigationStatus;
  priority: InvestigationPriority;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvestigationCreate {
  transaction_id: string;
  title: string;
  description: string;
  priority: InvestigationPriority;
}

export interface InvestigationUpdate {
  title?: string;
  description?: string;
  status?: InvestigationStatus;
  priority?: InvestigationPriority;
  assigned_to?: string | null;
}
