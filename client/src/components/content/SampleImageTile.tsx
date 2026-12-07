import React, { useState } from "react";
import {
  Box,
  Chip,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "../../utils/cloudinary";

/** One entry in a photo's ⋮ menu, such as "Set as main photo". */
export interface SampleImageAction {
  label: string;
  onSelect: () => Promise<unknown> | void;
  /** Shown in red; such actions usually also ask to confirm. */
  destructive?: boolean;
  /** Ask before running the action. */
  confirm?: { title: string; description: string };
}

interface SampleImageTileProps {
  url: string;
  alt: string;
  photoId?: string;
  isFeaturedPhoto?: boolean;
  /** A label pinned to the photo, such as "Main" or "Cover". */
  badge?: string;
  actions?: SampleImageAction[];
  /** True while one of this grid's actions is running. */
  busy?: boolean;
  onAction?: (action: SampleImageAction) => void;
  onImageClick: (url: string, imageId?: string, isFeatured?: boolean) => void;
}

const SampleImageTile: React.FC<SampleImageTileProps> = ({
  url,
  alt,
  photoId,
  isFeaturedPhoto,
  badge,
  actions = [],
  busy = false,
  onAction,
  onImageClick,
}) => {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const hasActions = actions.length > 0 && !!onAction;

  return (
    <Box sx={{ position: "relative", height: "100%" }}>
      <img
        src={optimizeImageUrl(url, 1200)}
        srcSet={getResponsiveImageSrcSet(url, [400, 800, 1200, 1600])}
        sizes="(max-width: 900px) 80vw, 480px"
        loading="lazy"
        alt={alt}
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 12,
          cursor: "pointer",
          objectFit: "cover",
          display: "block",
        }}
        onClick={() => onImageClick(url, photoId, isFeaturedPhoto)}
      />

      {badge && (
        <Chip
          label={badge}
          size="small"
          sx={{
            position: "absolute",
            top: 8,
            left: 8,
            bgcolor: "rgba(0, 0, 0, 0.65)",
            color: "common.white",
            fontWeight: 600,
            pointerEvents: "none",
          }}
        />
      )}

      {hasActions && (
        <>
          <IconButton
            size="small"
            aria-label={`Photo options for ${alt}`}
            aria-haspopup="menu"
            disabled={busy}
            onClick={(e) => setMenuAnchor(e.currentTarget)}
            sx={{
              position: "absolute",
              top: 6,
              right: 6,
              bgcolor: "rgba(0, 0, 0, 0.55)",
              color: "common.white",
              "&:hover": { bgcolor: "rgba(0, 0, 0, 0.75)" },
            }}
          >
            <MoreVertIcon fontSize="small" />
          </IconButton>
          <Menu
            anchorEl={menuAnchor}
            open={!!menuAnchor}
            onClose={() => setMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            {actions.map((action) => (
              <MenuItem
                key={action.label}
                onClick={() => {
                  setMenuAnchor(null);
                  onAction?.(action);
                }}
              >
                <ListItemText
                  sx={action.destructive ? { color: "error.main" } : undefined}
                >
                  {action.label}
                </ListItemText>
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </Box>
  );
};

export default SampleImageTile;
