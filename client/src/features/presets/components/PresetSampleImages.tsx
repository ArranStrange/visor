import React from "react";
import { Button } from "@mui/material";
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
  // The after image is already in the before/after slider above, so the
  // grid holds sample photos only. The cover is the after image unless one of
  // these was chosen; only a chosen cover gets a badge.
  const coverUrl = thumbnail || afterImage;
  const customCover = !!thumbnail && thumbnail !== afterImage;
  const coverBadge = (url: string) =>
    customCover && url === thumbnail ? "Cover" : undefined;

  const sampleActions = (image: SampleImage): SampleImageAction[] => {
    if (!canManagePhotos) return [];
    const actions: SampleImageAction[] = [];
    const isCover = customCover && image.url === thumbnail;
    if (isCover && onResetCoverPhoto) {
      actions.push({
        label: "Use the after image as cover",
        onSelect: onResetCoverPhoto,
      });
    } else if (onSetCoverPhoto && image.url !== coverUrl) {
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
          description: isCover
            ? "This is the preset's cover. Deleting it puts the cover back on the after image. This can't be undone."
            : "This removes the photo from the preset. This can't be undone.",
        },
      });
    }
    return actions;
  };

  const images: SampleImageItem[] = sampleImages.map((image) => ({
    key: image.id,
    url: image.url,
    alt: image.caption || `Sample image for ${presetTitle}`,
    photoId: image.id,
    isFeaturedPhoto: image.isFeaturedPhoto,
    badge: coverBadge(image.url),
    actions: sampleActions(image),
  }));

  return (
    <SampleImages
      images={images}
      onImageClick={onImageClick}
      emptyMessage={
        showAddButton
          ? "Shot something with this preset? Add your photo and show others how it looks in the wild."
          : "Photos people take with this preset will show up here."
      }
      actionButton={
        showAddButton && onAddPhotoClick ? (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={onAddPhotoClick}
            sx={{ borderRadius: 999 }}
          >
            Add your photo
          </Button>
        ) : undefined
      }
    />
  );
};

export default PresetSampleImages;
