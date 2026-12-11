import React from "react";
import { Button, Stack } from "@mui/material";
import MarkReadIcon from "@mui/icons-material/MarkEmailRead";
import SettingsIcon from "@mui/icons-material/Settings";
import { Link as RouterLink } from "react-router-dom";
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
        ? "Comments, mentions, likes and saves on your work show up here."
        : unreadCount > 0
          ? `${unreadCount} unread of ${totalCount}`
          : "You're all caught up."
    }
    actions={
      <Stack direction="row" spacing={1}>
        {unreadCount > 0 && (
          <Button
            variant="outlined"
            startIcon={<MarkReadIcon />}
            onClick={onMarkAllAsRead}
            sx={{ borderRadius: 999 }}
          >
            Mark all as read
          </Button>
        )}
        <Button
          component={RouterLink}
          to="/settings/account"
          startIcon={<SettingsIcon />}
          sx={{ borderRadius: 999 }}
        >
          Settings
        </Button>
      </Stack>
    }
  />
);

export default NotificationsHeader;
