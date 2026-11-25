
import type {
  RiskLevel,
  Transaction,
} from "../types/api";

export interface FraudRiskOverview {
  level: RiskLevel;
  score: number;
  severity: "NORMAL" | "ELEVATED" | "SEVERE" | "CRITICAL";
  label: string;
}

export interface FraudRiskGroup {
  level: RiskLevel;
  count: number;
  percentage: number;
}

const riskOrder: RiskLevel[] = [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
];

const severityLabels: Record<
  RiskLevel,
  FraudRiskOverview["severity"]
> = {
  LOW: "NORMAL",
  MEDIUM: "ELEVATED",
  HIGH: "SEVERE",
  CRITICAL: "CRITICAL",
};

export const fraudService = {
  getRiskOverview(
    transaction: Transaction
  ): FraudRiskOverview {
    return {
      level: transaction.risk_level,
      score: Number(transaction.risk_score) || 0,
      severity: severityLabels[transaction.risk_level],
      label: `${transaction.risk_level} RISK`,
    };
  },

  groupTransactionsByRisk(
    transactions: Transaction[]
  ): FraudRiskGroup[] {
    const counts: Record<RiskLevel, number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    };

    transactions.forEach((transaction) => {
      counts[transaction.risk_level] += 1;
    });

    const total = transactions.length;

    return riskOrder.map((level) => ({
      level,
      count: counts[level],
      percentage:
        total > 0
          ? Number(
              ((counts[level] / total) * 100).toFixed(2)
            )
          : 0,
    }));
  },

  getHighRiskTransactions(
    transactions: Transaction[]
  ): Transaction[] {
    return transactions.filter(
      (transaction) =>
        transaction.risk_level === "HIGH" ||
        transaction.risk_level === "CRITICAL"
    );
  },

  getCriticalTransactions(
    transactions: Transaction[]
  ): Transaction[] {
    return transactions.filter(
      (transaction) =>
        transaction.risk_level === "CRITICAL"
    );
  },

  getAverageRiskScore(
    transactions: Transaction[]
  ): number {
    if (transactions.length === 0) return 0;

    const total = transactions.reduce(
      (sum, transaction) =>
        sum + (Number(transaction.risk_score) || 0),
      0
    );

    return Number(
      (total / transactions.length).toFixed(2)
    );
  },

  getRiskExplanation(
    transaction: Transaction
  ): string {
    switch (transaction.risk_level) {
      case "CRITICAL":
        return "The backend has classified this transaction as critical risk. It requires priority review.";

      case "HIGH":
        return "The backend has classified this transaction as high risk. Further investigation is recommended.";

      case "MEDIUM":
        return "The backend has classified this transaction as medium risk. Review it according to your monitoring policy.";

      case "LOW":
        return "The backend has classified this transaction as low risk.";

      default:
        return "Risk classification is unavailable.";
    }
  },
};

export default fraudService;
