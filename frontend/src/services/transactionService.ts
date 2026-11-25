
import api from "../lib/api";

import type {
  PaginatedTransactions,
  RiskLevel,
  Transaction,
} from "../types/api";

export const transactionService = {
  async getTransactions(
    accessToken: string,
    page = 1,
    pageSize = 100
  ): Promise<PaginatedTransactions> {
    if (!accessToken) {
      throw new Error("Authentication is required.");
    }

    return api.getTransactions(accessToken, {
      page,
      page_size: pageSize,
    });
  },

  async getTransactionsByRisk(
    accessToken: string,
    riskLevel: RiskLevel,
    page = 1,
    pageSize = 100
  ): Promise<PaginatedTransactions> {
    if (!accessToken) {
      throw new Error("Authentication is required.");
    }

    return api.getTransactions(accessToken, {
      page,
      page_size: pageSize,
      risk_level: riskLevel,
    });
  },

  getTransactionById(
    transactions: Transaction[],
    transactionId: string
  ): Transaction | undefined {
    return transactions.find(
      (transaction) =>
        transaction.transaction_id === transactionId
    );
  },

  searchTransactions(
    transactions: Transaction[],
    searchTerm: string
  ): Transaction[] {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return transactions;

    return transactions.filter((transaction) =>
      [
        transaction.transaction_id,
        transaction.merchant,
        transaction.location,
        transaction.risk_level,
      ].some((value) =>
        String(value).toLowerCase().includes(term)
      )
    );
  },
};

export default transactionService;
