
export type NotificationLevel =
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export interface NioryxNotification {
  id: string;
  title: string;
  message: string;
  level: NotificationLevel;
  createdAt: string;
  transactionId?: string;
  read: boolean;
}
