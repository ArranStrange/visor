import React, { memo, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import AddToListDialog from "@/features/lists/components/AddToListDialog";
import { blurPlaceholderUrl } from "@/utils/cloudinary";
import ImageOptimizer from "@/components/media/ImageOptimizer";
import CardShell, { CardShellRenderState } from "@/components/cards/CardShell";
import CardDetails from "@/components/cards/CardDetails";
import { moreLikeThisHref } from "@/components/cards/moreLikeThis";
import HoverPhotoCycle from "@/components/cards/HoverPhotoCycle";
import CompatibilityChip from "@/features/compatibility/components/CompatibilityChip";
import type { RecipeCompatibilitySettings } from "@/features/compatibility";
import { overlayTopLeftStyles } from "@/theme/cardOverlays";
import { useAuth } from "@/context/AuthContext";
import NoPhotoCover from "./NoPhotoCover";
import type { SpecSheetSettings } from "../utils/specSheet";

const filmSimCardStyles = {
  transition: "transform 0.2s ease-in-out, boxShadow 0.2s ease-in-out",
};

interface FilmSimCardProps {
  id: string;
  name: string;
  slug: string;
  thumbnail: string;
  /** Every sample photo, cover first; extra ones cycle on hover. */
  photos?: string[];
  featured?: boolean;
  tags?: Array<{
    id?: string;
    displayName: string;
  }>;
  creator?: {
    username: string;
    avatar?: string;
    id?: string;
  };
  /** Sensor generations the recipe declares, for the compatibility verdict. */
  compatibleSensors?: string[] | null;
  /**
   * Recipe settings: the compatibility verdict reads some, and a card with
   * no photo prints the rest as its cover.
   */
  settings?: (RecipeCompatibilitySettings & SpecSheetSettings) | null;
  /** A draft only its creator can see; badged so they can tell it apart. */
  draft?: boolean;
}

const draftBadgeStyles = {
  px: 1,
  py: 0.25,
  borderRadius: "6px",
  bgcolor: "rgba(0, 0, 0, 0.6)",
  color: "common.white",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  lineHeight: 1.6,
  backdropFilter: "blur(6px)",
} as const;

const FilmSimCard: React.FC<FilmSimCardProps> = memo(
  ({
    id,
    name,
    slug,
    thumbnail,
    photos = [],
    tags,
    creator,
    compatibleSensors,
    settings,
    draft = false,
  }) => {
    const [addToListOpen, setAddToListOpen] = React.useState(false);
    const { user } = useAuth();
    const hasPhoto = Boolean(thumbnail) || photos.length > 0;
    const isOwner = Boolean(user?.id && creator?.id && user.id === creator.id);

    const handleAddToList = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setAddToListOpen(true);
    }, []);

    const handleCloseDialog = useCallback(() => {
      setAddToListOpen(false);
    }, []);

    return (
      <CardShell
        aspectRatio="2/3"
        navigateTo={`/filmsim/${slug}`}
        navigationBlocked={addToListOpen}
        cardSx={filmSimCardStyles}
        renderMedia={renderMedia}
        placeholderUrl={hasPhoto ? blurPlaceholderUrl(thumbnail) : undefined}
      >
        {/* Always on show when a camera is set (the chip renders nothing
            otherwise): what suits your camera is the one thing worth
            putting on the clean wall. Hover spells out the verdict. */}
        <Box
          className="compatibility-chip"
          sx={{ ...overlayTopLeftStyles, gap: 0.75 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Unlike the chip, always shown: a draft should never be
              mistaken for a published recipe. */}
          {draft && (
            <Typography
              component="span"
              data-testid="film-sim-draft-badge"
              sx={draftBadgeStyles}
            >
              Draft
            </Typography>
          )}
          <CompatibilityChip
            settings={settings}
            compatibleSensors={compatibleSensors}
            onImage
            compact
          />
        </Box>

        <CardDetails
          title={name}
          kind="Film sim"
          creator={creator}
          onSave={handleAddToList}
          moreLikeThisHref={moreLikeThisHref(name, "films", tags)}
        />

        <AddToListDialog
          open={addToListOpen}
          onClose={handleCloseDialog}
          filmSimId={id}
          itemName={name}
        />
      </CardShell>
    );

    function renderMedia({ isHovered, isMobile }: CardShellRenderState) {
      if (!hasPhoto) {
        return <NoPhotoCover settings={settings} isOwner={isOwner} />;
      }
      return (
        <>
          <ImageOptimizer
            src={thumbnail || photos[0]}
            alt={name}
            aspectRatio="2:3"
            loading="lazy"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
          <HoverPhotoCycle
            photos={photos}
            alt={name}
            active={isHovered && !isMobile}
            swipeable={isMobile}
          />
        </>
      );
    }
  }
);

FilmSimCard.displayName = "FilmSimCard";

export default FilmSimCard;
