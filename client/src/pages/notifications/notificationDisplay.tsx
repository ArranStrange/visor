import React from "react";
import { formatDistanceToNow } from "date-fns";
import ChatIcon from "@mui/icons-material/Chat";
import PersonIcon from "@mui/icons-material/Person";
import ReplyIcon from "@mui/icons-material/Reply";
import LikeIcon from "@mui/icons-material/Favorite";
import MentionIcon from "@mui/icons-material/AlternateEmail";
import SaveIcon from "@mui/icons-material/BookmarkAdded";
import AdminIcon from "@mui/icons-material/AdminPanelSettings";
import FlagIcon from "@mui/icons-material/Flag";
import DraftIcon from "@mui/icons-material/EditNote";
import {
  Notification,
  NotificationType,
} from "@/features/notifications/types/notifications";

// Shared by the bell's drawer and the notifications page, so the two always
// agree on icons, wording and where a tap goes.

export function getNotificationIcon(
  type: NotificationType
): React.ReactElement {
  switch (type) {
    case NotificationType.DISCUSSION_REPLY:
    case NotificationType.DISCUSSION_OWNER_REPLY:
      return <ReplyIcon fontSize="small" />;
    case NotificationType.MENTION:
      return <MentionIcon fontSize="small" />;
    case NotificationType.FOLLOW:
      return <PersonIcon fontSize="small" />;
    case NotificationType.LIKE:
      return <LikeIcon fontSize="small" />;
    case NotificationType.SAVE:
      return <SaveIcon fontSize="small" />;
    case NotificationType.DRAFTS:
      return <DraftIcon fontSize="small" />;
    case NotificationType.ADMIN_ACTION:
      return <AdminIcon fontSize="small" />;
    case NotificationType.REPORT_UPDATE:
      return <FlagIcon fontSize="small" />;
    default:
      return <ChatIcon fontSize="small" />;
  }
}

export function getNotificationColor(type: NotificationType): string {
  switch (type) {
    case NotificationType.DISCUSSION_REPLY:
    case NotificationType.DISCUSSION_OWNER_REPLY:
      return "primary.main";
    case NotificationType.MENTION:
      return "warning.main";
    case NotificationType.FOLLOW:
      return "info.main";
    case NotificationType.LIKE:
      return "error.main";
    case NotificationType.SAVE:
      return "success.main";
    default:
      return "text.secondary";
  }
}

export function getTypeLabel(type: NotificationType): string {
  switch (type) {
    case NotificationType.DISCUSSION_REPLY:
    case NotificationType.DISCUSSION_OWNER_REPLY:
      return "Reply";
    case NotificationType.MENTION:
      return "Mention";
    case NotificationType.FOLLOW:
      return "Follow";
    case NotificationType.LIKE:
      return "Like";
    case NotificationType.SAVE:
      return "Save";
    case NotificationType.DRAFTS:
      return "Drafts";
    case NotificationType.ADMIN_ACTION:
      return "Admin";
    case NotificationType.REPORT_UPDATE:
      return "Report";
    default:
      return "Update";
  }
}

/** Where tapping a notification goes, or null when there is nowhere to go. */
export function notificationPath(notification: Notification): string | null {
  if (notification.link) return notification.link;
  if (notification.discussionId)
    return `/discussions/${notification.discussionId}`;
  const item = notification.linkedItem;
  if (item?.slug) {
    return item.type === "FILMSIM"
      ? `/filmsim/${item.slug}`
      : `/preset/${item.slug}`;
  }
  return null;
}

/** "5 minutes ago", from activityAt when grouped activity moved it up. */
export function formatWhen(notification: Notification): string {
  const raw = notification.activityAt || notification.createdAt;
  // Older servers sent epoch milliseconds as a string.
  const date = /^\d+$/.test(raw ?? "") ? new Date(Number(raw)) : new Date(raw);
  if (isNaN(date.getTime())) return "Recently";
  return formatDistanceToNow(date, { addSuffix: true });
}
