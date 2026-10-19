export type NotificationType =
  | 'order_new'
  | 'order_status'
  | 'order_cancelled'
  | 'stock_alert'
  | 'promotion';

export interface NotificationItem {
  id: string;
  userId: string | null;
  role: string | null;
  title: string;
  message: string;
  type: NotificationType;
  link: string | null;
  isRead: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsResponse {
  data: NotificationItem[];
  unreadCount: number;
}
