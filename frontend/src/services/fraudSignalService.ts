
import type { Transaction } from "../types/api";

export interface FraudSignal {
  id: string;
  transactionId: string;
  merchant: string;
  location: string;
  amount: number;
  riskLevel: Transaction["risk_level"];
  riskScore: number;
  timestamp: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  description: string;
}

export const fraudSignalService = {
  generateSignals(
    transactions: Transaction[]
  ): FraudSignal[] {
    return transactions
      .filter(
        (transaction) =>
          transaction.risk_level !== "LOW"
      )
      .map((transaction) => ({
        id: `SIGNAL-${transaction.transaction_id}`,
        transactionId: transaction.transaction_id,
        merchant: transaction.merchant,
        location: transaction.location,
        amount: Number(transaction.amount) || 0,
        riskLevel: transaction.risk_level,
        riskScore: Number(transaction.risk_score) || 0,
        timestamp: transaction.timestamp,
        priority: transaction.risk_level,
        description:
          `${transaction.risk_level} risk classification received from the NIORYX backend.`,
      }))
      .sort((a, b) => {
        const priority: Record<string, number> = {
          CRITICAL: 4,
          HIGH: 3,
          MEDIUM: 2,
          LOW: 1,
        };

        return (
          priority[b.priority] - priority[a.priority] ||
          new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime()
        );
      });
  },

  getSignalCount(signals: FraudSignal[]) {
    return signals.length;
  },

  getSignalsByPriority(
    signals: FraudSignal[],
    priority: FraudSignal["priority"]
  ) {
    return signals.filter(
      (signal) => signal.priority === priority
    );
  },
};

export default fraudSignalService;
