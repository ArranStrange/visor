import React from "react";
import { Box, IconButton, Tooltip } from "@mui/material";
import { alpha } from "@mui/material/styles";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import MoreVertIcon from "@mui/icons-material/MoreVert";

interface DetailActionBarProps {
  /** The page's main actions, e.g. Download and Save. */
  children?: React.ReactNode;
  featured: boolean;
  isAdmin: boolean;
  /** Signed-in visitors get the ⋮ menu too, because Report lives in it. */
  showMenu: boolean;
  onFeaturedToggle: () => void;
  onMenuOpen: (event: React.MouseEvent<HTMLElement>) => void;
  menuButtonTestId?: string;
}

const iconButtonSx = {
  width: 40,
  height: 40,
  border: 1,
  borderColor: "divider",
} as const;

/** The row of actions under a preset or film sim opener. */
const DetailActionBar: React.FC<DetailActionBarProps> = ({
  children,
  featured,
  isAdmin,
  showMenu,
  onFeaturedToggle,
  onMenuOpen,
  menuButtonTestId,
}) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1,
      py: { xs: 2.5, md: 3 },
    }}
  >
    {children}
    <Box sx={{ flex: 1 }} />
    {isAdmin && (
      <Tooltip title={featured ? "Remove from featured" : "Feature on home"}>
        <IconButton
          onClick={onFeaturedToggle}
          aria-label={
            featured ? "Remove from featured" : "Feature on the home page"
          }
          aria-pressed={featured}
          sx={(theme) => ({
            ...iconButtonSx,
            ...(featured && {
              backgroundColor: alpha(theme.palette.secondary.main, 0.12),
            }),
          })}
        >
          {featured ? (
            <StarIcon fontSize="small" sx={{ color: "secondary.main" }} />
          ) : (
            <StarBorderIcon fontSize="small" />
          )}
        </IconButton>
      </Tooltip>
    )}
    {showMenu && (
      <IconButton
        onClick={onMenuOpen}
        aria-label="More options"
        aria-haspopup="menu"
        sx={iconButtonSx}
        data-cy={menuButtonTestId}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
    )}
  </Box>
);

export default DetailActionBar;
