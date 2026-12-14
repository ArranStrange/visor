import React from "react";
import { Box, Button, Typography } from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import { useNavigate } from "react-router-dom";

interface EmptyNotificationsStateProps {
  filter: "all" | "unread" | "read";
}

// A calm empty state on the page itself, with somewhere to go next.
const EmptyNotificationsState: React.FC<EmptyNotificationsStateProps> = ({
  filter,
}) => {
  const navigate = useNavigate();
  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        borderTop: 1,
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 1.5,
      }}
    >
      <NotificationsNoneIcon sx={{ fontSize: 40, color: "text.disabled" }} />
      <Typography sx={{ fontSize: "1.25rem", fontWeight: 600 }}>
        {getEmptyMessage(filter)}
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 480 }}>
        Share a preset or film sim, or join a discussion, and you'll hear when
        people comment, like or save.
      </Typography>
      <Button
        variant="outlined"
        onClick={() => navigate("/search")}
        sx={{ borderRadius: 999, mt: 1 }}
      >
        Browse presets and film sims
      </Button>
    </Box>
  );
};

function getEmptyMessage(filter: "all" | "unread" | "read"): string {
  switch (filter) {
    case "unread":
      return "No unread notifications";
    case "read":
      return "No read notifications";
    default:
      return "Nothing here yet";
  }
}

export default EmptyNotificationsState;
