
import type { Transaction, RiskLevel } from "./api";

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  riskLevel?: RiskLevel | "ALL";
}

export interface TransactionReport {
  generatedAt: string;
  totalTransactions: number;
  totalAmount: number;
  averageRiskScore: number;
  transactions: Transaction[];
}

export interface ReportExportOptions {
  filename?: string;
  includeHeaders?: boolean;
}
