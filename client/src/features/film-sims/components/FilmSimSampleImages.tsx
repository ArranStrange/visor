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

interface FilmSimSampleImagesProps {
  filmSimName: string;
  sampleImages?: SampleImage[];
  onImageClick: (url: string, imageId?: string, isFeatured?: boolean) => void;
  showAddButton?: boolean;
  /** Shows each photo's menu. The server allows only the creator. */
  canManagePhotos?: boolean;
  onSetMainPhoto?: (imageId: string) => Promise<unknown>;
  onDeletePhoto?: (imageId: string) => Promise<unknown>;
}

const FilmSimSampleImages: React.FC<FilmSimSampleImagesProps> = ({
  filmSimName,
  sampleImages = [],
  onImageClick,
  showAddButton = false,
  canManagePhotos = false,
  onSetMainPhoto,
  onDeletePhoto,
}) => {
  const photoActions = (image: SampleImage, index: number) => {
    if (!canManagePhotos) return [];
    const actions: SampleImageAction[] = [];
    if (index > 0 && onSetMainPhoto) {
      actions.push({
        label: "Set as main photo",
        onSelect: () => onSetMainPhoto(image.id),
      });
    }
    // A film sim keeps at least one photo.
    if (sampleImages.length > 1 && onDeletePhoto) {
      actions.push({
        label: "Delete photo",
        destructive: true,
        onSelect: () => onDeletePhoto(image.id),
        confirm: {
          title: "Delete photo",
          description:
            index === 0
              ? "This is the main photo. Deleting it makes the next photo the main one. This can't be undone."
              : "This removes the photo from the film simulation. This can't be undone.",
        },
      });
    }
    return actions;
  };

  const images: SampleImageItem[] = sampleImages.map((image, index) => ({
    key: image.id,
    url: image.url,
    alt: image.caption || `Sample image for ${filmSimName}`,
    photoId: image.id,
    isFeaturedPhoto: image.isFeaturedPhoto,
    // Cards and share previews use the first photo.
    badge: index === 0 && sampleImages.length > 1 ? "Main" : undefined,
    actions: photoActions(image, index),
  }));

  return (
    <SampleImages
      images={images}
      onImageClick={onImageClick}
      actionButton={
        showAddButton ? (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            size="small"
            disabled={true}
            title="Photo upload feature coming soon"
          >
            Add Photo
          </Button>
        ) : undefined
      }
    />
  );
};

export default FilmSimSampleImages;
