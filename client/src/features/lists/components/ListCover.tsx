import React, { useMemo } from "react";
import { Avatar, Box, IconButton, Tooltip, Typography } from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import { useNavigate } from "react-router-dom";
import { optimizeImageUrl } from "@/utils/cloudinary";
import ListMosaic, {
  listCoverImages,
} from "@/features/lists/components/ListMosaic";
import { pluralize } from "@/utils/pluralize";
import type {
  FilmSimSummary,
  PresetSummary,
  UserSummary,
} from "@/types/graphql";

export interface ListCoverProps {
  id: string;
  name: string;
  description?: string;
  owner: UserSummary;
  presets: PresetSummary[];
  filmSims: FilmSimSummary[];
  isFeatured?: boolean;
  /** Admins see a star to feature or unfeature the list. */
  onToggleFeatured?: (e: React.MouseEvent) => void;
}

/**
 * A list as a collection cover: one large photo with two smaller ones beside
 * it, then the list's name set large with a byline. Short lists fill the
 * same frame (one photo full, two side by side) so no cover has gaps.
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
}) => {
  const navigate = useNavigate();
  const images = useMemo(
    () => listCoverImages(presets, filmSims),
    [presets, filmSims]
  );
  const total = (presets?.length || 0) + (filmSims?.length || 0);

  return (
    <Box
      component="article"
      role="link"
      tabIndex={0}
      aria-label={`${name}, a list by ${owner?.username}`}
      onClick={() => navigate(`/list/${id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter") navigate(`/list/${id}`);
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
        // Same 12px corners as the preset and film sim cards.
        sx={{ aspectRatio: "4 / 3", borderRadius: 1 }}
      >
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

      <Box sx={{ pt: 1.75 }}>
        <Typography
          component="h2"
          sx={{
            fontWeight: 800,
            letterSpacing: "-0.025em",
            lineHeight: 1.08,
            fontSize: { xs: "1.5rem", md: "1.75rem" },
            m: 0,
          }}
        >
          {name}
        </Typography>
        {description && (
          <Typography
            color="text.secondary"
            sx={{
              mt: 0.75,
              fontSize: "0.9375rem",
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
          <Avatar
            src={optimizeImageUrl(owner?.avatar, 100)}
            alt=""
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/profile/${owner.id}`);
            }}
            sx={{ width: 22, height: 22, fontSize: 12, cursor: "pointer" }}
          >
            {owner?.username?.charAt(0)?.toUpperCase()}
          </Avatar>
          <span>
            by {owner?.username} · {pluralize(total, "item")}
          </span>
        </Box>
      </Box>
    </Box>
  );
};

export default ListCover;
