export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
  recipientId: string;
  senderId?: string;
  discussionId?: string;
  postId?: string;
  linkedItem?: {
    type: string;
    id: string;
    title: string;
    slug?: string;
  };
  /** In-app path to open when tapped. */
  link?: string | null;
  /** How many events are folded into this one (1 unless grouped). */
  count?: number;
  /** When it last changed; grouped notifications move up with new activity. */
  activityAt?: string | null;
}

export enum NotificationType {
  DISCUSSION_REPLY = "DISCUSSION_REPLY",
  DISCUSSION_OWNER_REPLY = "DISCUSSION_OWNER_REPLY",
  MENTION = "MENTION",
  FOLLOW = "FOLLOW",
  LIKE = "LIKE",
  SAVE = "SAVE",
  /** A weekly reminder about drafts still waiting for a photo. */
  DRAFTS = "DRAFTS",
  ADMIN_ACTION = "ADMIN_ACTION",
  REPORT_UPDATE = "REPORT_UPDATE",
  INFO = "INFO",
}

export interface NotificationSettings {
  replies: boolean;
  mentions: boolean;
  likes: boolean;
  saves: boolean;
  drafts: boolean;
  push: boolean;
}

export interface NotificationConnection {
  notifications: Notification[];
  totalCount: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  unreadCount: number;
}

export interface MarkNotificationReadInput {
  notificationId: string;
}

export interface MarkAllNotificationsReadInput {
  userId: string;
}

export interface DeleteNotificationInput {
  notificationId: string;
}
