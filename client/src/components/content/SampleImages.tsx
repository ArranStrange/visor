import React, { useState } from "react";
import { Alert, Box, Typography } from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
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
  title?: string;
}

export const sectionTitleSx = {
  fontWeight: 800,
  letterSpacing: "-0.025em",
  lineHeight: 1.1,
  fontSize: { xs: "1.5rem", md: "1.875rem" },
  m: 0,
} as const;

const SampleImages: React.FC<SampleImagesProps> = ({
  images,
  onImageClick,
  actionButton,
  emptyMessage = "No sample images yet.",
  title = "Sample photos",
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
    <Box component="section" sx={{ my: { xs: 5, md: 7 } }}>
      <Box
        display="flex"
        alignItems="flex-end"
        justifyContent="space-between"
        gap={2}
        mb={2.5}
      >
        <Typography component="h2" sx={sectionTitleSx}>
          {title}
        </Typography>
        {hasImages && actionButton}
      </Box>
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {hasImages ? (
        // A sideways gallery of large photos that snaps one at a time.
        <Box
          role="list"
          sx={{
            display: "flex",
            gap: { xs: 1.5, md: 2 },
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
            mx: { xs: -2, sm: 0 },
            px: { xs: 2, sm: 0 },
            pb: 1,
          }}
        >
          {images.map((image) => (
            <Box
              role="listitem"
              key={image.key}
              sx={{
                flex: "0 0 auto",
                width: images.length === 1
                  ? { xs: "100%", md: "66%" }
                  : { xs: "80%", sm: "56%", md: "44%" },
                aspectRatio: "4 / 5",
                scrollSnapAlign: "start",
              }}
            >
              <SampleImageTile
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
            </Box>
          ))}
        </Box>
      ) : (
        <Box
          sx={{
            border: "1px dashed",
            borderColor: "divider",
            borderRadius: 1,
            px: { xs: 3, md: 5 },
            py: { xs: 5, md: 7 },
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 1.5,
          }}
        >
          <PhotoCameraOutlinedIcon sx={{ fontSize: 32, color: "text.disabled" }} />
          <Typography sx={{ fontWeight: 600, fontSize: "1.125rem" }}>
            No photos here yet
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 460 }}>
            {emptyMessage}
          </Typography>
          {actionButton && <Box sx={{ mt: 1 }}>{actionButton}</Box>}
        </Box>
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
