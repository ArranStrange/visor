import React from "react";
import { Box, Typography, Button } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SampleImages, {
  SampleImageAction,
  SampleImageItem,
} from "@/components/content/SampleImages";

interface SampleImage {
  id: string;
  url: string;
  caption?: string;
  isFeaturedPhoto?: boolean;
}

interface PresetSampleImagesProps {
  afterImage?: string;
  presetTitle: string;
  sampleImages?: SampleImage[];
  onImageClick: (url: string, imageId?: string, isFeatured?: boolean) => void;
  onAddPhotoClick?: () => void;
  showAddButton?: boolean;
  /** The cover the creator chose (a URL); cards fall back to the after image. */
  thumbnail?: string | null;
  /** Shows each photo's menu. The server allows the creator and admins. */
  canManagePhotos?: boolean;
  onSetCoverPhoto?: (imageId: string) => Promise<unknown>;
  /** Puts the cover back on the after image. */
  onResetCoverPhoto?: () => Promise<unknown>;
  onDeletePhoto?: (imageId: string) => Promise<unknown>;
}

const PresetSampleImages: React.FC<PresetSampleImagesProps> = ({
  afterImage,
  presetTitle,
  sampleImages = [],
  onImageClick,
  onAddPhotoClick,
  showAddButton = false,
  thumbnail,
  canManagePhotos = false,
  onSetCoverPhoto,
  onResetCoverPhoto,
  onDeletePhoto,
}) => {
  const coverUrl = thumbnail || afterImage;
  const photoCount = (afterImage ? 1 : 0) + sampleImages.length;
  const coverBadge = (url: string) =>
    photoCount > 1 && url === coverUrl ? "Cover" : undefined;

  const afterImageActions = (): SampleImageAction[] =>
    canManagePhotos && onResetCoverPhoto && thumbnail && thumbnail !== afterImage
      ? [{ label: "Set as cover", onSelect: onResetCoverPhoto }]
      : [];

  const sampleActions = (image: SampleImage): SampleImageAction[] => {
    if (!canManagePhotos) return [];
    const actions: SampleImageAction[] = [];
    if (onSetCoverPhoto && image.url !== coverUrl) {
      actions.push({
        label: "Set as cover",
        onSelect: () => onSetCoverPhoto(image.id),
      });
    }
    if (onDeletePhoto) {
      actions.push({
        label: "Delete photo",
        destructive: true,
        onSelect: () => onDeletePhoto(image.id),
        confirm: {
          title: "Delete photo",
          description:
            image.url === coverUrl
              ? "This is the preset's cover. Deleting it puts the cover back on the after image. This can't be undone."
              : "This removes the photo from the preset. This can't be undone.",
        },
      });
    }
    return actions;
  };

  const hasImages = !!afterImage || sampleImages.length > 0;

  if (!hasImages && !showAddButton) {
    return (
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          No sample images yet.
        </Typography>
      </Box>
    );
  }

  const images: SampleImageItem[] = [
    ...(afterImage
      ? [
          {
            key: "after-image",
            url: afterImage,
            alt: `After applying ${presetTitle}`,
            badge: coverBadge(afterImage),
            actions: afterImageActions(),
          },
        ]
      : []),
    ...sampleImages.map((image) => ({
      key: image.id,
      url: image.url,
      alt: image.caption || `Sample image for ${presetTitle}`,
      photoId: image.id,
      isFeaturedPhoto: image.isFeaturedPhoto,
      badge: coverBadge(image.url),
      actions: sampleActions(image),
    })),
  ];

  return (
    <SampleImages
      images={images}
      onImageClick={onImageClick}
      actionButton={
        showAddButton && onAddPhotoClick ? (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={onAddPhotoClick}
            size="small"
          >
            Add Your Photo
          </Button>
        ) : undefined
      }
    />
  );
};

export default PresetSampleImages;
