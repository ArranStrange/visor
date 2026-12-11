import React, { useEffect, useRef, useState } from "react";
import {
  IconButton,
  Badge,
  Typography,
  Box,
  Button,
  CircularProgress,
  Avatar,
  Drawer,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/context/NotificationContext";
import { Notification } from "@/features/notifications/types/notifications";
import {
  formatWhen,
  getNotificationColor,
  getNotificationIcon,
  notificationPath,
} from "@/pages/notifications/notificationDisplay";

const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const {
    unreadCount,
    notifications,
    loading,
    markAsRead,
    markAllAsRead,
    refetchNotifications,
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);

  // The unread count is polled; the list is not. When the count moves, or
  // the drawer opens, fetch the list again so the two never disagree.
  const lastCount = useRef(unreadCount);
  useEffect(
    function refreshListWhenCountChanges() {
      if (lastCount.current === unreadCount) return;
      lastCount.current = unreadCount;
      refetchNotifications();
    },
    [unreadCount, refetchNotifications]
  );

  const handleOpen = () => {
    setIsOpen(true);
    refetchNotifications();
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleNotificationClick = async (notification: Notification) => {
    await markAsRead(notification.id);
    const path = notificationPath(notification);
    if (path) navigate(path);
    handleClose();
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const recentNotifications = notifications.slice(0, 10);

  return (
    <>
      <IconButton
        onClick={handleOpen}
        aria-label={
          unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"
        }
        color="inherit"
        sx={{ position: "relative" }}
      >
        <Badge
          badgeContent={unreadCount}
          color="error"
          max={99}
          invisible={unreadCount === 0}
        >
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Drawer
        anchor="right"
        open={isOpen}
        onClose={handleClose}
        sx={{
          "& .MuiDrawer-paper": {
            width: "33.333%",
            minWidth: 350,
            maxWidth: 450,
            height: "100vh",
            boxShadow: (theme) =>
              `-4px 0 20px ${theme.palette.overlay.scrimSubtle}`,
            border: "none",
            borderRadius: 0,
          },
        }}
        transitionDuration={300}
        BackdropProps={{
          sx: {
            backgroundColor: "overlay.scrimMedium",
          },
        }}
      >
        <Box
          sx={{
            height: "100vh",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.paper",
          }}
        >
          <Box
            sx={{
              p: 3,
              borderBottom: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
              position: "sticky",
              top: 0,
              zIndex: 1,
            }}
          >
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="h5" fontWeight="bold">
                Notifications
              </Typography>
              <Box display="flex" alignItems="center" gap={1}>
                {unreadCount > 0 && (
                  <Button
                    size="small"
                    onClick={handleMarkAllAsRead}
                    disabled={loading}
                  >
                    Mark all read
                  </Button>
                )}
                <IconButton
                  onClick={handleClose}
                  size="small"
                  aria-label="Close notifications"
                >
                  <CloseIcon />
                </IconButton>
              </Box>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {unreadCount} unread • {notifications.length} total
            </Typography>
          </Box>

          <Box
            sx={{
              flex: 1,
              overflow: "auto",
              p: 2,
            }}
          >
            {loading ? (
              <Box display="flex" justifyContent="center" py={2}>
                <CircularProgress size={24} />
              </Box>
            ) : recentNotifications.length === 0 ? (
              <Box textAlign="center" py={3}>
                <NotificationsIcon
                  sx={{ fontSize: 48, color: "text.secondary", mb: 1 }}
                />
                <Typography variant="body2" color="text.secondary">
                  No notifications yet
                </Typography>
              </Box>
            ) : (
              recentNotifications.map((notification) => (
                <Box
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 2,
                    py: 2,
                    px: 2,
                    cursor: "pointer",
                    backgroundColor: notification.isRead
                      ? "transparent"
                      : "action.hover",
                    borderRadius: 1,
                    mb: 1,
                    "&:hover": {
                      backgroundColor: "action.selected",
                    },
                    transition: "background-color 0.2s ease",
                  }}
                >
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: getNotificationColor(notification.type),
                      color: "white",
                    }}
                  >
                    {getNotificationIcon(notification.type)}
                  </Avatar>

                  <Box flex={1} minWidth={0}>
                    <Typography
                      variant="body2"
                      fontWeight={notification.isRead ? "normal" : "bold"}
                      sx={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        mb: 0.5,
                      }}
                    >
                      {notification.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        display: "block",
                        mb: 0.5,
                      }}
                    >
                      {notification.message}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatWhen(notification)}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </Box>

          {recentNotifications.length > 0 && (
            <Box
              sx={{
                p: 2,
                borderTop: 1,
                borderColor: "divider",
                bgcolor: "background.paper",
              }}
            >
              <Button
                fullWidth
                onClick={() => {
                  navigate("/notifications");
                  handleClose();
                }}
                size="small"
              >
                View all notifications
              </Button>
            </Box>
          )}
        </Box>
      </Drawer>
    </>
  );
};

export default NotificationBell;
