import React, { useState } from "react";
import { Alert, Box, Typography } from "@mui/material";
import SampleImageTile, { type SampleImageAction } from "./SampleImageTile";
import DeleteContentDialog from "./DeleteContentDialog";
import { getErrorMessage } from "../../utils/errorHandling";

export type { SampleImageAction } from "./SampleImageTile";

export interface SampleImageItem {
  key: string;
  url: string;
  alt: string;
  photoId?: string;
  isFeaturedPhoto?: boolean;
  /** A label pinned to the photo, such as "Main" or "Cover". */
  badge?: string;
  /** The photo's ⋮ menu; leave empty for viewers who can't manage photos. */
  actions?: SampleImageAction[];
}

interface SampleImagesProps {
  images: SampleImageItem[];
  onImageClick: (url: string, imageId?: string, isFeatured?: boolean) => void;
  actionButton?: React.ReactNode;
  emptyMessage?: string;
}

const SampleImages: React.FC<SampleImagesProps> = ({
  images,
  onImageClick,
  actionButton,
  emptyMessage = "No sample images yet.",
}) => {
  const hasImages = images.length > 0;
  const [pendingConfirm, setPendingConfirm] =
    useState<SampleImageAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: SampleImageAction) => {
    setBusy(true);
    setError(null);
    try {
      await action.onSelect();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      setError(getErrorMessage(err, `Couldn't ${action.label.toLowerCase()}`));
    } finally {
      setBusy(false);
    }
  };

  const handleAction = (action: SampleImageAction) => {
    if (action.confirm) {
      setPendingConfirm(action);
    } else {
      void run(action);
    }
  };

  return (
    <Box sx={{ mt: 4, mb: 4 }}>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        mb={2}
      >
        <Typography variant="h6">Sample Images</Typography>
        {actionButton}
      </Box>
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {hasImages ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              md: "1fr 1fr",
              lg: "repeat(3, 1fr)",
            },
            gap: 2,
          }}
        >
          {images.map((image) => (
            <SampleImageTile
              key={image.key}
              url={image.url}
              alt={image.alt}
              photoId={image.photoId}
              isFeaturedPhoto={image.isFeaturedPhoto}
              badge={image.badge}
              actions={image.actions}
              busy={busy}
              onAction={handleAction}
              onImageClick={onImageClick}
            />
          ))}
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {emptyMessage}
        </Typography>
      )}

      <DeleteContentDialog
        open={!!pendingConfirm}
        title={pendingConfirm?.confirm?.title ?? ""}
        description={pendingConfirm?.confirm?.description ?? ""}
        deleting={busy}
        onClose={() => !busy && setPendingConfirm(null)}
        onConfirm={() => pendingConfirm && void run(pendingConfirm)}
      />
    </Box>
  );
};

export default SampleImages;
