
import type {
  RiskLevel,
  Transaction,
} from "../types/api";

export interface DashboardSummary {
  totalTransactions: number;
  totalTransactionValue: number;
  highRiskTransactions: number;
  criticalTransactions: number;
  mediumRiskTransactions: number;
  lowRiskTransactions: number;
  averageRiskScore: number;
  riskDistribution: Record<RiskLevel, number>;
  recentTransactions: Transaction[];
}

const emptyDistribution: Record<RiskLevel, number> = {
  LOW: 0,
  MEDIUM: 0,
  HIGH: 0,
  CRITICAL: 0,
};

export const dashboardService = {
  calculateSummary(
    transactions: Transaction[]
  ): DashboardSummary {
    const riskDistribution = { ...emptyDistribution };

    let totalTransactionValue = 0;
    let totalRiskScore = 0;

    for (const transaction of transactions) {
      riskDistribution[transaction.risk_level] += 1;

      totalTransactionValue += Number(transaction.amount) || 0;
      totalRiskScore += Number(transaction.risk_score) || 0;
    }

    const totalTransactions = transactions.length;

    const averageRiskScore =
      totalTransactions > 0
        ? totalRiskScore / totalTransactions
        : 0;

    return {
      totalTransactions,
      totalTransactionValue,
      highRiskTransactions:
        riskDistribution.HIGH,
      criticalTransactions:
        riskDistribution.CRITICAL,
      mediumRiskTransactions:
        riskDistribution.MEDIUM,
      lowRiskTransactions:
        riskDistribution.LOW,
      averageRiskScore: Number(
        averageRiskScore.toFixed(2)
      ),
      riskDistribution,
      recentTransactions: [...transactions]
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime()
        )
        .slice(0, 10),
    };
  },

  calculateRiskPercentage(
    count: number,
    total: number
  ): number {
    if (total <= 0) return 0;

    return Number(((count / total) * 100).toFixed(2));
  },
};

export default dashboardService;
