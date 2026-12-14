import React, { memo, useCallback, useMemo } from "react";
import {
  blurPlaceholderUrl,
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "@/utils/cloudinary";
import AddToListDialog from "@/features/lists/components/AddToListDialog";
import AnimatedBeforeAfterSlider from "@/components/media/AnimatedBeforeAfterSlider";
import CardShell, { CardShellRenderState } from "@/components/cards/CardShell";
import CardDetails from "@/components/cards/CardDetails";
import { moreLikeThisHref } from "@/components/cards/moreLikeThis";
import {
  getPresetCoverUrl,
  hasCustomPresetCover,
} from "@/features/presets/utils/presetCover";
import { Box } from "@mui/material";
import DraftBadge from "@/components/cards/DraftBadge";
import NoPhotoCover from "@/features/film-sims/components/NoPhotoCover";
import { overlayTopLeftStyles } from "@/theme/cardOverlays";
import { useAuth } from "@/context/AuthContext";

interface PresetImage {
  url?: string | null;
}

interface PresetCardProps {
  slug: string;
  title: string;
  afterImage?: string | PresetImage | null;
  beforeImage?: string | PresetImage | null;
  /** The cover photo the creator chose, if any. */
  thumbnail?: string | null;
  tags: { displayName: string }[];
  creator?: {
    username: string;
    avatar?: string;
    id?: string;
  };
  id?: string;
  featured?: boolean;
  /** A draft only its creator can see; badged so they can tell it apart. */
  draft?: boolean;
}

const PresetCard: React.FC<PresetCardProps> = memo(
  ({
    slug,
    title,
    afterImage,
    beforeImage,
    thumbnail,
    tags,
    creator,
    id,
    draft = false,
  }) => {
    const [addToListOpen, setAddToListOpen] = React.useState(false);
    const { user } = useAuth();
    const isOwner = Boolean(user?.id && creator?.id && user.id === creator.id);

    // A chosen cover replaces the before/after pair on the card: it shows
    // on its own, with no comparison on hover.
    const customCover = hasCustomPresetCover({ thumbnail, afterImage });

    // Only a draft can have no photo yet (published presets need one).
    const afterImageUrl = useMemo(
      () => getPresetCoverUrl({ thumbnail, afterImage }) ?? "",
      [thumbnail, afterImage]
    );
    const hasPhoto = Boolean(afterImageUrl);

    const beforeImageUrl = useMemo(() => {
      if (customCover || !beforeImage) return null;
      if (typeof beforeImage === "string") return beforeImage;
      // Check multiple possible structures
      if (beforeImage.url) return beforeImage.url;
      // Check if it's an object with nested url (GraphQL structure)
      if (typeof beforeImage === "object" && "url" in beforeImage) {
        return beforeImage.url || null;
      }
      console.warn(
        "PresetCard: beforeImage has unexpected structure:",
        beforeImage
      );
      return null;
    }, [beforeImage, customCover]);

    const optimizedAfterImageUrl =
      optimizeImageUrl(afterImageUrl, 800) || afterImageUrl;
    const optimizedBeforeImageUrl = optimizeImageUrl(beforeImageUrl, 800);
    const afterImageSrcSet = getResponsiveImageSrcSet(
      afterImageUrl,
      [300, 600, 800]
    );
    const beforeImageSrcSet = getResponsiveImageSrcSet(
      beforeImageUrl,
      [300, 600, 800]
    );

    const handleAddToList = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setAddToListOpen(true);
    }, []);

    const handleCloseDialog = useCallback(() => {
      setAddToListOpen(false);
    }, []);

    return (
      <CardShell
        aspectRatio="4/5"
        navigateTo={`/preset/${slug}`}
        navigationBlocked={addToListOpen}
        renderMedia={renderMedia}
        placeholderUrl={hasPhoto ? blurPlaceholderUrl(afterImageUrl) : undefined}
      >
        {draft && (
          <Box sx={overlayTopLeftStyles}>
            <DraftBadge />
          </Box>
        )}
        <CardDetails
          title={title}
          kind="Preset"
          creator={creator}
          onSave={handleAddToList}
          moreLikeThisHref={moreLikeThisHref(title, "presets", tags)}
        />

        <AddToListDialog
          open={addToListOpen}
          onClose={handleCloseDialog}
          presetId={id}
          itemName={title}
        />
      </CardShell>
    );

    function renderMedia({ isMobile, isHovered }: CardShellRenderState) {
      if (!hasPhoto) return <NoPhotoCover isOwner={isOwner} />;
      return (
        <AnimatedBeforeAfterSlider
          beforeImage={optimizedBeforeImageUrl}
          afterImage={optimizedAfterImageUrl}
          beforeImageSrcSet={beforeImageSrcSet}
          afterImageSrcSet={afterImageSrcSet}
          sizes="(max-width: 600px) 100vw, (max-width: 1200px) 50vw, 25vw"
          loading="lazy"
          isMobile={isMobile}
          isHovered={isHovered}
          label={title}
        />
      );
    }
  }
);

PresetCard.displayName = "PresetCard";

export default PresetCard;
