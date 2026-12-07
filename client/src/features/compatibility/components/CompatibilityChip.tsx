import React from "react";
import { Chip, Tooltip, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useCamera } from "@/context/CameraContext";
import { getCompatibilityVerdict } from "../verdict";
import type { CompatibilityStatus, CompatibilitySubject } from "../index";

/**
 * The five-state compatibility verdict, as a chip with the reasons in a
 * tooltip. Renders nothing when no camera is set — an UNVERIFIED chip on
 * every card would be noise, not information.
 */

type ChipColor = "success" | "info" | "warning" | "error" | "default";

const PRESENTATION: Record<
  CompatibilityStatus,
  { label: string; color: ChipColor; icon: React.ReactElement }
> = {
  FITS: {
    label: "Fits your camera",
    color: "success",
    icon: <CheckCircleIcon />,
  },
  FITS_WITH_SUBSTITUTIONS: {
    label: "Fits, with tweaks",
    color: "info",
    icon: <SwapHorizIcon />,
  },
  PARTIAL: {
    label: "Partly fits",
    color: "warning",
    icon: <WarningAmberIcon />,
  },
  INCOMPATIBLE: {
    label: "Not on your camera",
    color: "error",
    icon: <ErrorOutlineIcon />,
  },
  UNVERIFIED: {
    label: "Not checked",
    color: "default",
    icon: <HelpOutlineIcon />,
  },
};

interface CompatibilityChipProps extends CompatibilitySubject {
  size?: "small" | "medium";
  /** Show the chip even when the verdict is UNVERIFIED. */
  showUnverified?: boolean;
  /** Sitting on a photo: give it a dark backing so it reads on any image. */
  onImage?: boolean;
  /** Icon only (the label stays for screen readers and the tooltip). */
  compact?: boolean;
}

const CompatibilityChip: React.FC<CompatibilityChipProps> = ({
  settings,
  compatibleSensors,
  size = "small",
  showUnverified = false,
  onImage = false,
  compact = false,
}) => {
  const { cameraKey } = useCamera();
  const verdict = getCompatibilityVerdict(cameraKey, {
    settings,
    compatibleSensors,
  });

  if (verdict.status === "UNVERIFIED" && !showUnverified) return null;

  const { label, color, icon } = PRESENTATION[verdict.status];
  const tooltip = verdict.reasons.length
    ? verdict.reasons.map((reason) => (
        <Typography key={reason} variant="caption" component="p">
          {reason}
        </Typography>
      ))
    : "Every setting in this recipe is available on your camera.";

  return (
    <Tooltip title={<>{tooltip}</>} arrow>
      <Chip
        data-testid="compatibility-chip"
        data-status={verdict.status}
        size={size}
        variant="outlined"
        icon={icon}
        label={label}
        aria-label={label}
        // White text on a dark fill, no outline; only the icon carries the
        // verdict's colour. The icon gets even room on both sides so the
        // chip can collapse to a circle around it (cards do this on hover).
        sx={{
          color: onImage ? "common.white" : "text.primary",
          border: "none",
          bgcolor: onImage ? "rgba(0, 0, 0, 0.72)" : "action.selected",
          fontWeight: 600,
          maxWidth: "100%",
          ...(onImage && { backdropFilter: "blur(4px)" }),
          "& .MuiChip-icon": {
            color: color === "default" ? "inherit" : `${color}.main`,
            mx: "3px",
          },
          "& .MuiChip-label": {
            pl: 0.5,
            pr: 1.25,
            maxWidth: 220,
            whiteSpace: "nowrap",
            transition:
              "max-width .25s ease, opacity .2s ease, padding .25s ease",
            ...(compact && { maxWidth: 0, opacity: 0, px: 0 }),
          },
        }}
      />
    </Tooltip>
  );
};

export default CompatibilityChip;
