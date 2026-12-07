import React from "react";
import { Button } from "@mui/material";
import MarkReadIcon from "@mui/icons-material/MarkEmailRead";
import PageHeader from "../../components/ui/PageHeader";

interface NotificationsHeaderProps {
  unreadCount: number;
  totalCount: number;
  onMarkAllAsRead: () => void;
}

const NotificationsHeader: React.FC<NotificationsHeaderProps> = ({
  unreadCount,
  totalCount,
  onMarkAllAsRead,
}) => (
  <PageHeader
    title="Notifications"
    standfirst={
      totalCount === 0
        ? "Replies, follows and saves will show up here."
        : unreadCount > 0
          ? `${unreadCount} unread of ${totalCount}`
          : "You're all caught up."
    }
    actions={
      unreadCount > 0 ? (
        <Button
          variant="outlined"
          startIcon={<MarkReadIcon />}
          onClick={onMarkAllAsRead}
          sx={{ borderRadius: 999 }}
        >
          Mark all as read
        </Button>
      ) : undefined
    }
  />
);

export default NotificationsHeader;
