import React from "react";
import { Box, type SxProps, type Theme } from "@mui/material";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import { getResponsiveImageSrcSet, optimizeImageUrl } from "@/utils/cloudinary";
import type { FilmSimSummary, PresetSummary } from "@/types/graphql";

const BIG_WIDTHS = [480, 800, 1200];
const SMALL_WIDTHS = [240, 400, 600];

export const listCoverImages = (
  presets: PresetSummary[],
  filmSims: FilmSimSummary[]
) =>
  [
    ...(presets || []).map((p) => getPresetCoverUrl(p)),
    ...(filmSims || []).map((f) => f.sampleImages?.[0]?.url),
  ].filter((url): url is string => Boolean(url));

const Photo: React.FC<{
  url: string;
  big?: boolean;
  alt: string;
  sizes?: string;
}> = ({ url, big, alt, sizes }) => (
  <Box
    component="img"
    src={optimizeImageUrl(url, big ? 800 : 400)}
    srcSet={getResponsiveImageSrcSet(url, big ? BIG_WIDTHS : SMALL_WIDTHS)}
    sizes={
      sizes ??
      (big
        ? "(max-width: 900px) 66vw, 400px"
        : "(max-width: 900px) 33vw, 200px")
    }
    loading="lazy"
    alt={alt}
    sx={{
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block",
      transition: "transform .6s ease",
    }}
  />
);

interface ListMosaicProps {
  images: string[];
  name: string;
  className?: string;
  sx?: SxProps<Theme>;
  /** Wider frames (a list's own page) ask for bigger images. */
  wide?: boolean;
  children?: React.ReactNode;
}

/**
 * The list's photos as one frame: a large photo with two smaller ones
 * stacked beside it. One or two photos fill the frame on their own, so a
 * short list never leaves a gap.
 */
const ListMosaic: React.FC<ListMosaicProps> = ({
  images,
  name,
  className,
  sx,
  wide,
  children,
}) => {
  const shown = images.slice(0, 3);
  return (
    <Box
      className={className}
      sx={[
        {
          position: "relative",
          overflow: "hidden",
          bgcolor: "surface.raised",
          display: "grid",
          gap: "3px",
          gridTemplateColumns:
            shown.length >= 3
              ? "2fr 1fr"
              : shown.length === 2
                ? "1fr 1fr"
                : "1fr",
          gridTemplateRows: shown.length >= 3 ? "1fr 1fr" : "1fr",
          "& > .mosaic-cell": { overflow: "hidden", minHeight: 0 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {shown.length === 0 && (
        <Box
          className="mosaic-cell"
          sx={{
            display: "grid",
            placeItems: "center",
            color: "text.disabled",
            fontSize: "0.875rem",
          }}
        >
          Nothing in this list yet
        </Box>
      )}
      {shown.map((url, idx) => {
        const big = idx === 0 || shown.length < 3;
        return (
          <Box
            key={`${url}-${idx}`}
            className="mosaic-cell"
            sx={shown.length >= 3 && idx === 0 ? { gridRow: "1 / 3" } : {}}
          >
            <Photo
              url={url}
              big={big}
              alt={idx === 0 ? `${name} cover` : ""}
              sizes={
                wide
                  ? big
                    ? "(max-width: 900px) 100vw, 800px"
                    : "(max-width: 900px) 50vw, 400px"
                  : undefined
              }
            />
          </Box>
        );
      })}
      {children}
    </Box>
  );
};

export default ListMosaic;
