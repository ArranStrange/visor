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

const placeholderImage = "/placeholder-image.jpg";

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
}

const PresetCard: React.FC<PresetCardProps> = memo(
  ({ slug, title, afterImage, beforeImage, thumbnail, tags, creator, id }) => {
    const [addToListOpen, setAddToListOpen] = React.useState(false);

    // A chosen cover replaces the before/after pair on the card: it shows
    // on its own, with no comparison on hover.
    const customCover = hasCustomPresetCover({ thumbnail, afterImage });

    const afterImageUrl = useMemo(
      () => getPresetCoverUrl({ thumbnail, afterImage }) ?? placeholderImage,
      [thumbnail, afterImage]
    );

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
        placeholderUrl={blurPlaceholderUrl(afterImageUrl)}
      >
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
