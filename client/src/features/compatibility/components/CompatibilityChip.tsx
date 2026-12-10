import React from "react";
import { Chip, Tooltip, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useCamera } from "@/context/CameraContext";
import { getMultiCameraVerdict } from "../multiCamera";
import type { CompatibilityStatus, CompatibilitySubject } from "../index";

/**
 * The five-state compatibility verdict, as a chip naming the user's cameras
 * that fit, with each camera's reasons in a tooltip. With several cameras it
 * shows the best verdict any of them gets. Renders nothing when no camera is
 * set — an UNVERIFIED chip on every card would be noise, not information.
 */

type ChipColor = "success" | "info" | "warning" | "error" | "default";

const PRESENTATION: Record<
  CompatibilityStatus,
  { color: ChipColor; icon: React.ReactElement; short: string }
> = {
  FITS: { color: "success", icon: <CheckCircleIcon />, short: "Fits" },
  FITS_WITH_SUBSTITUTIONS: {
    color: "info",
    icon: <SwapHorizIcon />,
    short: "Fits, with tweaks",
  },
  PARTIAL: {
    color: "warning",
    icon: <WarningAmberIcon />,
    short: "Partly fits",
  },
  INCOMPATIBLE: {
    color: "error",
    icon: <ErrorOutlineIcon />,
    short: "Doesn't fit",
  },
  UNVERIFIED: {
    color: "default",
    icon: <HelpOutlineIcon />,
    short: "Not checked",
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
  const { cameraKeys } = useCamera();
  const verdict = getMultiCameraVerdict(cameraKeys, {
    settings,
    compatibleSensors,
  });

  if (verdict.status === "UNVERIFIED" && !showUnverified) return null;

  const { color, icon } = PRESENTATION[verdict.status];
  const label = verdict.label;
  const several = verdict.perCamera.length > 1;
  // One line of reasons per camera; with several, each starts with how that
  // body fares, so the tooltip answers "which of mine can shoot this?".
  const tooltip = verdict.perCamera.length
    ? verdict.perCamera.map(({ name, verdict: own }) => (
        <Typography key={name} variant="caption" component="p" sx={{ mb: 0.5 }}>
          {several && (
            <strong>
              {name}: {PRESENTATION[own.status].short}.{" "}
            </strong>
          )}
          {own.reasons.length
            ? own.reasons.join(" ")
            : `Every setting in this recipe is available on ${several ? "it" : `your ${name}`}.`}
        </Typography>
      ))
    : "Set your camera to see whether this recipe fits it.";

  return (
    <Tooltip title={<>{tooltip}</>} arrow>
      <Chip
        data-testid="compatibility-chip"
        data-status={verdict.status}
        size={size}
        variant="outlined"
        icon={icon}
        label={label}
        // The tick says "fits" on screen; say it aloud too.
        aria-label={
          verdict.status === "FITS" ||
          verdict.status === "FITS_WITH_SUBSTITUTIONS"
            ? `Fits ${label}`
            : label
        }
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
