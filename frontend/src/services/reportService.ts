
import type { Transaction } from "../types/api";
import type {
  ReportFilters,
  TransactionReport,
} from "../types/report";

export const reportService = {
  filterTransactions(
    transactions: Transaction[],
    filters: ReportFilters
  ): Transaction[] {
    return transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.timestamp);

      if (
        filters.startDate &&
        transactionDate < new Date(filters.startDate)
      ) {
        return false;
      }

      if (
        filters.endDate &&
        transactionDate > new Date(
          `${filters.endDate}T23:59:59.999`
        )
      ) {
        return false;
      }

      if (
        filters.riskLevel &&
        filters.riskLevel !== "ALL" &&
        transaction.risk_level !== filters.riskLevel
      ) {
        return false;
      }

      return true;
    });
  },

  generateTransactionReport(
    transactions: Transaction[]
  ): TransactionReport {
    const totalAmount = transactions.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    const averageRiskScore =
      transactions.length > 0
        ? transactions.reduce(
            (sum, item) => sum + Number(item.risk_score || 0),
            0
          ) / transactions.length
        : 0;

    return {
      generatedAt: new Date().toISOString(),
      totalTransactions: transactions.length,
      totalAmount,
      averageRiskScore: Number(averageRiskScore.toFixed(2)),
      transactions,
    };
  },

  exportCSV(transactions: Transaction[], filename = "nioryx-transactions.csv") {
    const headers = [
      "Transaction ID",
      "Merchant",
      "Amount",
      "Location",
      "Timestamp",
      "Risk Score",
      "Risk Level",
    ];

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = transactions.map((item) =>
      [
        item.transaction_id,
        item.merchant,
        item.amount,
        item.location,
        item.timestamp,
        item.risk_score,
        item.risk_level,
      ]
        .map(escapeCSV)
        .join(",")
    );

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows,
    ].join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;
    anchor.click();

    URL.revokeObjectURL(url);
  },
};

export default reportService;
