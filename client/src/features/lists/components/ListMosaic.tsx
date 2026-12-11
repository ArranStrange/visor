import React from "react";
import {
  Box,
  useMediaQuery,
  type SxProps,
  type Theme,
} from "@mui/material";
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

/** The most photos the big cell flips through. */
const CYCLE_MAX = 10;

/**
 * Steps through `count` photos while the pointer is over the cover (none
 * when motion is reduced), and on a sideways swipe. `armed` turns true on
 * the first hover or touch, so the extra photos only load when wanted.
 */
const useCoverCycle = (count: number) => {
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [hovering, setHovering] = React.useState(false);
  const [armed, setArmed] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const touchX = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!hovering || reduce || count < 2) return;
    // The first step comes quickly, so the hover visibly does something.
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % count),
      index === 0 ? 450 : 1300
    );
    return () => clearTimeout(timer);
  }, [hovering, reduce, count, index]);

  const step = (by: number) => setIndex((i) => (i + by + count) % count);

  const handlers =
    count < 2
      ? {}
      : {
          onMouseEnter: () => {
            setArmed(true);
            setHovering(true);
          },
          onMouseLeave: () => {
            setHovering(false);
            setIndex(0);
          },
          onTouchStart: (e: React.TouchEvent) => {
            setArmed(true);
            touchX.current = e.touches[0]?.clientX ?? null;
          },
          onTouchEnd: (e: React.TouchEvent) => {
            const start = touchX.current;
            touchX.current = null;
            const end = e.changedTouches[0]?.clientX;
            if (start == null || end == null) return;
            const dx = end - start;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
          },
        };

  return { index, armed, reduce, handlers };
};

/** One small bar per photo along the bottom of the big cell. */
const CycleDots: React.FC<{ count: number; index: number }> = ({
  count,
  index,
}) => (
  <Box
    aria-hidden
    className="cycle-dots"
    sx={{
      position: "absolute",
      left: 10,
      right: 10,
      bottom: 10,
      display: "flex",
      gap: "4px",
      pointerEvents: "none",
      opacity: 0,
      transition: "opacity .3s ease",
      // Phones can't hover, so they always see there's more to swipe.
      "@media (hover: none)": { opacity: 1 },
    }}
  >
    {Array.from({ length: count }, (_, i) => (
      <Box
        key={i}
        sx={{
          flex: 1,
          height: 3,
          borderRadius: 2,
          bgcolor: "common.white",
          opacity: i === index ? 0.95 : 0.35,
          transition: "opacity .3s ease",
          boxShadow: "0 0 4px rgba(0,0,0,0.35)",
        }}
      />
    ))}
  </Box>
);

interface ListMosaicProps {
  images: string[];
  name: string;
  className?: string;
  sx?: SxProps<Theme>;
  /** Wider frames (a list's own page) ask for bigger images. */
  wide?: boolean;
  /** Flip the big photo through the rest of the list on hover or swipe. */
  cycle?: boolean;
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
  cycle = false,
  children,
}) => {
  const shown = images.slice(0, 3);
  // The big cell flips through the photos not already on show beside it.
  const pool = cycle
    ? [images[0], ...images.slice(shown.length >= 3 ? 3 : 1)]
        .filter(Boolean)
        .slice(0, CYCLE_MAX)
    : [];
  const { index, armed, reduce, handlers } = useCoverCycle(pool.length);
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
          "&:hover .cycle-dots": { opacity: 1 },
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
        const sizes = wide
          ? big
            ? "(max-width: 900px) 100vw, 800px"
            : "(max-width: 900px) 50vw, 400px"
          : undefined;
        if (idx === 0 && pool.length > 1) {
          return (
            <Box
              key={`${url}-${idx}`}
              className="mosaic-cell"
              {...handlers}
              sx={{
                position: "relative",
                touchAction: "pan-y",
                ...(shown.length >= 3 ? { gridRow: "1 / 3" } : {}),
              }}
            >
              {(armed ? pool : pool.slice(0, 1)).map((photo, p) => (
                <Box
                  key={photo}
                  sx={{
                    position: p === 0 ? "relative" : "absolute",
                    inset: 0,
                    height: "100%",
                    opacity: p === index ? 1 : 0,
                    transition: reduce ? "none" : "opacity .5s ease",
                  }}
                >
                  <Photo
                    url={photo}
                    big
                    alt={p === 0 ? `${name} cover` : ""}
                    sizes={sizes}
                  />
                </Box>
              ))}
              <CycleDots count={pool.length} index={index} />
            </Box>
          );
        }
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
              sizes={sizes}
            />
          </Box>
        );
      })}
      {children}
    </Box>
  );
};

export default ListMosaic;
