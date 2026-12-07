import React from "react";
import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "@/utils/cloudinary";
import type { PresetSummary } from "@/types/graphql";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import { sectionTitleSx } from "@/components/content/SampleImages";

interface FilmSimRecommendedPresetsProps {
  presets?: PresetSummary[];
  isOwner: boolean;
  onManageClick: () => void;
}

/**
 * Presets the creator pairs with this recipe, as an open row of photo tiles.
 * Hidden when there are none, except to the owner, who can add some.
 */
const FilmSimRecommendedPresets: React.FC<FilmSimRecommendedPresetsProps> = ({
  presets = [],
  isOwner,
  onManageClick,
}) => {
  const navigate = useNavigate();
  if (presets.length === 0 && !isOwner) return null;

  return (
    <Box component="section" sx={{ my: { xs: 5, md: 7 } }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
          mb: 2.5,
        }}
      >
        <Box>
          <Typography component="h2" sx={sectionTitleSx}>
            Pairs well with
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Lightroom presets the creator recommends with this recipe.
          </Typography>
        </Box>
        {isOwner && (
          <Button
            variant="outlined"
            onClick={onManageClick}
            sx={{ borderRadius: 999, flexShrink: 0 }}
          >
            Manage
          </Button>
        )}
      </Box>

      {presets.length === 0 ? (
        <Typography color="text.secondary">
          None yet. Use Manage to suggest presets that suit this recipe.
        </Typography>
      ) : (
        <Box
          role="list"
          sx={{
            display: "flex",
            gap: { xs: 1.5, md: 2 },
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
            pb: 1,
          }}
        >
          {presets.map((preset) => {
            const cover = getPresetCoverUrl(preset);
            return (
              <Box
                key={preset.id}
                role="listitem"
                onClick={() => navigate(`/preset/${preset.slug}`)}
                sx={{
                  flex: "0 0 auto",
                  width: { xs: "62%", sm: "38%", md: "28%" },
                  scrollSnapAlign: "start",
                  cursor: "pointer",
                  "&:hover img": { transform: "scale(1.04)" },
                  "&:hover .tile-title": { textDecoration: "underline" },
                }}
              >
                <Box
                  sx={{
                    aspectRatio: "4 / 5",
                    borderRadius: 1,
                    overflow: "hidden",
                    bgcolor: "surface.raised",
                  }}
                >
                  {cover && (
                    <img
                      src={optimizeImageUrl(cover, 600)}
                      srcSet={getResponsiveImageSrcSet(cover, [320, 480, 640, 960])}
                      sizes="(max-width: 600px) 62vw, 300px"
                      loading="lazy"
                      alt=""
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        transition: "transform .5s ease",
                      }}
                    />
                  )}
                </Box>
                <Typography
                  className="tile-title"
                  sx={{ mt: 1.25, fontWeight: 700, fontSize: "1.0625rem" }}
                >
                  {preset.title}
                </Typography>
                {preset.creator && (
                  <Typography color="text.secondary" sx={{ fontSize: "0.8125rem" }}>
                    by {preset.creator.username}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default FilmSimRecommendedPresets;
