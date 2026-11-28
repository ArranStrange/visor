import React from "react";
import { Box, Typography } from "@mui/material";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

/**
 * A standing marker that the app is running on saved data.
 *
 * Deliberately small and out of the way: the person this is for is
 * stood at their camera with the phone propped up, and the thing they
 * need to read is the setting value, not this. It sits bottom-left so
 * it clears the dial-in controls, which own the bottom-centre.
 */
const OfflineIndicator: React.FC = () => {
  const online = useOnlineStatus();

  if (online) return null;

  return (
    <Box
      role="status"
      sx={{
        position: "fixed",
        left: 12,
        bottom: 12,
        // Above the app bar and dialogs: an offline state that a
        // full-screen Dial-In Mode covers up is no use to anyone.
        zIndex: (theme) => theme.zIndex.tooltip,
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        px: 1,
        py: 0.5,
        borderRadius: 1,
        pointerEvents: "none",
        backgroundColor: "surface.overlay",
        border: 1,
        borderColor: "surface.border",
      }}
    >
      <CloudOffIcon sx={{ fontSize: 14, color: "text.secondary" }} />
      <Typography variant="caption" color="text.secondary">
        Offline
      </Typography>
    </Box>
  );
};

export default OfflineIndicator;
