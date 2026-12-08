import React from "react";
import { Box } from "@mui/material";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "@/utils/cloudinary";

/**
 * The pieces of a list's filmstrip cover, shared by the home page and the
 * list's own page: one photo full-bleed, crossfading through the list, and
 * a contact strip of its photos to jump between them.
 */

const WIDTHS = [480, 800, 1200, 1600, 2000];
/** The photos stacked full-bleed, only the current one showing. */
export const ListCrossfade: React.FC<{
  photos: string[];
  slide: number;
  reduce?: boolean;
  label: string;
}> = ({ photos, slide, reduce, label }) => (
  <>
    {photos.map((url, idx) => (
      <Box
        key={url}
        component="img"
        src={optimizeImageUrl(url, 2000)}
        srcSet={getResponsiveImageSrcSet(url, WIDTHS)}
        sizes="100vw"
        loading={idx === 0 ? "eager" : "lazy"}
        alt={`${label}, photo ${idx + 1}`}
        aria-hidden={idx !== slide}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: idx === slide ? 1 : 0,
          transition: reduce ? "none" : "opacity 1.2s ease",
        }}
      />
    ))}
  </>
);

/** The contact strip: one small photo per slide, the current one ringed. */
export const ListPhotoStrip: React.FC<{
  photos: string[];
  slide: number;
  onSelect: (idx: number) => void;
}> = ({ photos, slide, onSelect }) => {
  if (photos.length < 2) return null;
  return (
    <Box
      onClick={(e) => e.stopPropagation()}
      sx={{
        display: "flex",
        gap: { xs: 0.75, md: 1 },
        maxWidth: "100%",
        overflowX: "auto",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
        // Room for the ring on the current photo.
        p: "4px",
        m: "-4px",
      }}
    >
      {photos.map((url, idx) => (
        <Box
          key={url}
          component="button"
          type="button"
          aria-label={`Show photo ${idx + 1}`}
          aria-current={idx === slide}
          onClick={() => onSelect(idx)}
          sx={{
            flex: "0 0 auto",
            width: { xs: 52, md: 76 },
            aspectRatio: "4 / 5",
            p: 0,
            border: 0,
            borderRadius: 0.5,
            overflow: "hidden",
            cursor: "pointer",
            bgcolor: "transparent",
            outline: idx === slide ? "2px solid #fff" : "none",
            outlineOffset: 2,
            opacity: idx === slide ? 1 : 0.55,
            transition: "opacity .4s ease",
            "&:hover, &:focus-visible": { opacity: 1 },
          }}
        >
          <img
            src={optimizeImageUrl(url, 200)}
            alt=""
            loading="lazy"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        </Box>
      ))}
    </Box>
  );
};
