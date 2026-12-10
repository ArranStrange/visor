import React from "react";
import { IconButton } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Back from a preset, film sim or list on a phone, where there's no browser
 * back button on screen once the app is installed. It steps back through the
 * app's own history; opened straight from a link (nothing to go back to), it
 * goes home instead of leaving the site.
 */
const DetailBackButton: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  // React Router gives the first entry of a session the key "default".
  const cameFromInsideApp = location.key !== "default";

  return (
    <IconButton
      aria-label={cameFromInsideApp ? "Back" : "Home"}
      onClick={() => (cameFromInsideApp ? navigate(-1) : navigate("/"))}
      sx={{
        position: "absolute",
        top: 12,
        left: 12,
        zIndex: 2,
        display: { xs: "inline-flex", md: "none" },
        width: 40,
        height: 40,
        color: "common.white",
        bgcolor: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        "&:hover": { bgcolor: "rgba(0,0,0,0.6)" },
      }}
    >
      <ArrowBackIcon fontSize="small" />
    </IconButton>
  );
};

export default DetailBackButton;
