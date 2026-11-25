
import type { Transaction } from "../types/api";
import type {
  NioryxNotification,
  NotificationLevel,
} from "../types/notification";

export const notificationService = {
  generateFromTransactions(
    transactions: Transaction[]
  ): NioryxNotification[] {
    return transactions
      .filter(
        (transaction) =>
          transaction.risk_level === "HIGH" ||
          transaction.risk_level === "CRITICAL"
      )
      .map((transaction) => {
        const level: NotificationLevel =
          transaction.risk_level === "CRITICAL"
            ? "CRITICAL"
            : "WARNING";

        return {
          id: `RISK-${transaction.transaction_id}`,
          title:
            transaction.risk_level === "CRITICAL"
              ? "Critical risk transaction"
              : "High risk transaction",
          message:
            `${transaction.merchant} — ${transaction.location}`,
          level,
          createdAt: transaction.timestamp,
          transactionId: transaction.transaction_id,
          read: false,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  },

  getUnreadCount(
    notifications: NioryxNotification[]
  ): number {
    return notifications.filter(
      (notification) => !notification.read
    ).length;
  },

  markAsRead(
    notifications: NioryxNotification[],
    notificationId: string
  ): NioryxNotification[] {
    return notifications.map((notification) =>
      notification.id === notificationId
        ? { ...notification, read: true }
        : notification
    );
  },

  markAllAsRead(
    notifications: NioryxNotification[]
  ): NioryxNotification[] {
    return notifications.map((notification) => ({
      ...notification,
      read: true,
    }));
  },
};

export default notificationService;
