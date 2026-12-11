import React from "react";
import { Menu, MenuItem } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import MarkReadIcon from "@mui/icons-material/MarkEmailRead";
import MuteIcon from "@mui/icons-material/NotificationsOff";
import { Notification } from "@/features/notifications/types/notifications";

interface NotificationActionMenuProps {
  anchorEl: HTMLElement | null;
  selectedNotification: Notification | null;
  onClose: () => void;
  onMarkAsRead: (notificationId: string) => void;
  onDelete: () => void;
  /** Stop notifications from this notification's discussion. */
  onMuteDiscussion: (discussionId: string) => void;
}

const NotificationActionMenu: React.FC<NotificationActionMenuProps> = ({
  anchorEl,
  selectedNotification,
  onClose,
  onMarkAsRead,
  onDelete,
  onMuteDiscussion,
}) => {
  return (
    <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={onClose}>
      {selectedNotification && !selectedNotification.isRead && (
        <MenuItem onClick={handleMarkAsRead}>
          <MarkReadIcon sx={{ mr: 1 }} />
          Mark as read
        </MenuItem>
      )}
      {selectedNotification?.discussionId && (
        <MenuItem onClick={handleMute}>
          <MuteIcon sx={{ mr: 1 }} />
          Stop notifying me about this discussion
        </MenuItem>
      )}
      <MenuItem onClick={onDelete}>
        <DeleteIcon sx={{ mr: 1 }} />
        Delete
      </MenuItem>
    </Menu>
  );

  function handleMarkAsRead() {
    if (selectedNotification) {
      onMarkAsRead(selectedNotification.id);
    }
  }

  function handleMute() {
    if (selectedNotification?.discussionId) {
      onMuteDiscussion(selectedNotification.discussionId);
    }
  }
};

export default NotificationActionMenu;
