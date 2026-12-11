import React, { useMemo } from "react";
import { Avatar, Box, IconButton, Tooltip, Typography } from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import { useNavigate } from "react-router-dom";
import { optimizeImageUrl } from "@/utils/cloudinary";
import ListMosaic from "@/features/lists/components/ListMosaic";
import { listPhotos } from "@/features/lists/hooks/useListFilmstrip";
import { pluralize } from "@/utils/pluralize";
import { itemsLine } from "@/features/lists/itemsLine";
import {
  cameraFitLine,
  type ListCameraFit,
} from "@/features/lists/cameraFit";
import type {
  FilmSimSummary,
  PresetSummary,
  UserSummary,
} from "@/types/graphql";

/**
 * How big a cover is set. A spread runs the full width of the page with a
 * wide frame and a big title; a pair is half; a trio (the default) a third.
 */
export type ListCoverSize = "spread" | "pair" | "trio";

export interface ListCoverProps {
  id: string;
  name: string;
  description?: string;
  owner?: UserSummary;
  presets: PresetSummary[];
  filmSims: FilmSimSummary[];
  isFeatured?: boolean;
  /** Admins see a star to feature or unfeature the list. */
  onToggleFeatured?: (e: React.MouseEvent) => void;
  size?: ListCoverSize;
  /** Where the cover leads; a list's own page unless given. */
  to?: string;
  /** Small capitals over the photo's corner, such as "From VISOR". */
  badge?: string;
  /** Replaces the owner byline, for collections nobody owns. */
  byline?: React.ReactNode;
  /** Total items when the cover only carries some of them. */
  itemCount?: number;
  /** How many of its film sims the user's cameras can shoot. */
  fit?: ListCameraFit | null;
  /** The user's cameras as the badge names them, e.g. "X-T3". */
  fitCameras?: string;
}

const frameSx: Record<ListCoverSize, object> = {
  spread: { aspectRatio: { xs: "4 / 3", md: "21 / 9" } },
  pair: { aspectRatio: { xs: "4 / 3", md: "3 / 2" } },
  trio: { aspectRatio: "4 / 3" },
};

const titleSize: Record<ListCoverSize, object> = {
  spread: { xs: "1.875rem", md: "3rem" },
  pair: { xs: "1.625rem", md: "2.125rem" },
  trio: { xs: "1.5rem", md: "1.75rem" },
};

/**
 * A list as a collection cover: one large photo with two smaller ones beside
 * it (the large one flips through the rest of the list on hover or swipe),
 * then the list's name set large, what's in it, and a byline. Short lists
 * fill the same frame (one photo full, two side by side) so no cover has
 * gaps.
 */
const ListCover: React.FC<ListCoverProps> = ({
  id,
  name,
  description,
  owner,
  presets,
  filmSims,
  isFeatured,
  onToggleFeatured,
  size = "trio",
  to,
  badge,
  byline,
  itemCount,
  fit,
  fitCameras,
}) => {
  const navigate = useNavigate();
  const images = useMemo(
    () => listPhotos({ presets, filmSims }),
    [presets, filmSims]
  );
  const total =
    itemCount ?? (presets?.length || 0) + (filmSims?.length || 0);
  const inside = itemsLine(presets, filmSims, total);
  const href = to ?? `/list/${id}`;
  const open = () => navigate(href);

  return (
    <Box
      component="article"
      role="link"
      tabIndex={0}
      aria-label={
        owner ? `${name}, a list by ${owner.username}` : `${name}, a collection`
      }
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter") open();
      }}
      sx={{
        cursor: "pointer",
        outline: "none",
        "&:hover img, &:focus-visible img": { transform: "scale(1.03)" },
        "&:focus-visible .list-cover-frame": {
          outline: "2px solid",
          outlineColor: "text.primary",
          outlineOffset: 3,
        },
      }}
    >
      <ListMosaic
        className="list-cover-frame"
        images={images}
        name={name}
        cycle
        wide={size !== "trio"}
        // Same 12px corners as the preset and film sim cards.
        sx={{ ...frameSx[size], borderRadius: 1 }}
      >
        {badge && (
          <Box
            sx={{
              position: "absolute",
              top: 12,
              left: 12,
              px: 1.25,
              py: 0.5,
              borderRadius: 999,
              bgcolor: "overlay.scrimHeavy",
              color: "common.white",
              fontSize: "0.6875rem",
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              pointerEvents: "none",
            }}
          >
            {badge}
          </Box>
        )}
        {onToggleFeatured && (
          <Tooltip title={isFeatured ? "Unfeature" : "Feature on home"}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFeatured(e);
              }}
              aria-label={isFeatured ? "Unfeature list" : "Feature list"}
              sx={{
                position: "absolute",
                top: 10,
                right: 10,
                bgcolor: "overlay.scrimHeavy",
                color: "common.white",
                "&:hover": { bgcolor: "overlay.scrimSolid" },
              }}
            >
              {isFeatured ? (
                <StarIcon fontSize="small" color="warning" />
              ) : (
                <StarBorderIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        )}
      </ListMosaic>

      <Box sx={{ pt: size === "spread" ? 2.25 : 1.75 }}>
        <Typography
          component="h2"
          sx={{
            fontWeight: 800,
            letterSpacing: size === "spread" ? "-0.035em" : "-0.025em",
            lineHeight: 1.05,
            fontSize: titleSize[size],
            m: 0,
          }}
        >
          {name}
        </Typography>
        {inside && (
          <Typography
            sx={{
              mt: 0.75,
              fontSize: size === "spread" ? "1rem" : "0.9375rem",
              fontWeight: 500,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {inside}
          </Typography>
        )}
        {fit && fitCameras && (
          <Box
            sx={{
              mt: 0.75,
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: fit.fits === fit.total ? "text.primary" : "text.secondary",
              "& svg": { fontSize: 16 },
            }}
          >
            {fit.fits > 0 ? (
              <CheckCircleIcon sx={{ color: "success.main" }} />
            ) : (
              <CameraAltOutlinedIcon />
            )}
            {cameraFitLine(fit, fitCameras)}
          </Box>
        )}
        {description && (
          <Typography
            color="text.secondary"
            sx={{
              mt: 0.5,
              fontSize: "0.9375rem",
              maxWidth: size === "spread" ? 720 : undefined,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {description}
          </Typography>
        )}
        <Box
          sx={{
            mt: 1.25,
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: "text.secondary",
            fontSize: "0.8125rem",
          }}
        >
          {byline ?? (
            <>
              <Avatar
                src={optimizeImageUrl(owner?.avatar, 100)}
                alt=""
                onClick={(e) => {
                  e.stopPropagation();
                  if (owner) navigate(`/profile/${owner.id}`);
                }}
                sx={{ width: 22, height: 22, fontSize: 12, cursor: "pointer" }}
              >
                {owner?.username?.charAt(0)?.toUpperCase()}
              </Avatar>
              <span>
                by {owner?.username} · {pluralize(total, "item")}
              </span>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default ListCover;
