import React from "react";
import { Box, Tooltip } from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import CameraRollIcon from "@mui/icons-material/CameraRoll";

/** The icons the content type toggle uses, so cards match it. */
export const CONTENT_TYPE_ICONS = {
  preset: TuneIcon,
  filmsim: CameraRollIcon,
} as const;

const LABELS = { preset: "Preset", filmsim: "Film sim" } as const;

interface ContentTypeBadgeProps {
  type: keyof typeof CONTENT_TYPE_ICONS;
}

/**
 * A small glyph in a card's bottom-right corner saying whether it is a
 * preset or a film sim, using the same icons as the toggle above the grid.
 */
const ContentTypeBadge: React.FC<ContentTypeBadgeProps> = ({ type }) => {
  const Icon = CONTENT_TYPE_ICONS[type];
  return (
    <Tooltip title={LABELS[type]}>
      <Box
        role="img"
        aria-label={LABELS[type]}
        sx={{
          position: "absolute",
          right: (theme) => theme.spacing(1.5),
          bottom: (theme) => theme.spacing(1.5),
          zIndex: 3,
          width: 28,
          height: 28,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          color: "common.white",
          bgcolor: "overlay.scrimHeavy",
          backdropFilter: "blur(6px)",
          pointerEvents: "auto",
        }}
      >
        <Icon sx={{ fontSize: 16 }} />
      </Box>
    </Tooltip>
  );
};

export default ContentTypeBadge;
