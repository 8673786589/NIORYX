
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ApiErrorDetail {
  code?: string;
  message?: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success?: false;
  error?: ApiErrorDetail;
  detail?: string;
}

export interface ApiSuccessResponse {
  success: true;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthenticatedUser {
  user_id: string;
  email: string;
  role: string;
  is_active: boolean;
  email_verified?: boolean;
}

export interface Transaction {
  transaction_id: string;
  merchant: string;
  amount: number;
  location: string;
  timestamp: string;
  risk_score: number;
  risk_level: RiskLevel;
}

export interface PaginatedTransactions {
  page: number;
  page_size: number;
  total_transactions: number;
  total_pages: number;
  transactions: Transaction[];
}

export interface TransactionQuery {
  page?: number;
  page_size?: number;
  user_id?: string;
  risk_level?: RiskLevel;
}

export interface DatabaseHealth {
  success: boolean;
  service: string;
  health: {
    status: string;
    [key: string]: unknown;
  };
}
