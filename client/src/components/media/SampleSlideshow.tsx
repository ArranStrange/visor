import React from "react";
import { Box, useMediaQuery } from "@mui/material";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "@/utils/cloudinary";

interface SampleSlideshowProps {
  urls: string[];
  label: string;
  /** Put the dots on the left (when the title sits on the right). */
  dotsLeft?: boolean;
  interval?: number;
}

const WIDTHS = [800, 1200, 1600, 2000, 2560];

/**
 * Sample photos filling their box and crossfading slowly from one to the
 * next. Swipe or tap a dot to move; no autoplay under reduced motion.
 */
const SampleSlideshow: React.FC<SampleSlideshowProps> = ({
  urls,
  label,
  dotsLeft = false,
  interval = 5000,
}) => {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [slide, setSlide] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);
  const count = urls.length;

  React.useEffect(() => {
    if (count < 2 || reduceMotion) return;
    const timer = setInterval(() => setSlide((s) => (s + 1) % count), interval);
    return () => clearInterval(timer);
  }, [count, reduceMotion, interval, slide]);

  if (count === 0) return null;

  return (
    <Box
      sx={{ position: "absolute", inset: 0 }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (count < 2 || touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) < 40) return;
        setSlide((s) => (s + (dx < 0 ? 1 : -1) + count) % count);
      }}
    >
      {urls.map((url, idx) => (
        <Box
          key={url}
          component="img"
          src={optimizeImageUrl(url, 2000)}
          srcSet={getResponsiveImageSrcSet(url, WIDTHS)}
          sizes="100vw"
          loading={idx === 0 ? "eager" : "lazy"}
          alt={`${label}, sample ${idx + 1}`}
          aria-hidden={idx !== slide}
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: idx === slide ? 1 : 0,
            transition: reduceMotion ? "none" : "opacity 1.2s ease",
          }}
        />
      ))}
      {count > 1 && (
        <Box
          sx={{
            position: "absolute",
            top: { xs: 16, md: 24 },
            [dotsLeft ? "left" : "right"]: { xs: 20, md: 40 },
            display: "flex",
            gap: 0.75,
            zIndex: 2,
          }}
        >
          {urls.map((url, idx) => (
            <Box
              key={url}
              component="button"
              type="button"
              aria-label={`Show sample ${idx + 1}`}
              aria-current={idx === slide}
              onClick={() => setSlide(idx)}
              sx={{
                width: 8,
                height: 8,
                p: 0,
                border: 0,
                borderRadius: "50%",
                bgcolor: "common.white",
                opacity: idx === slide ? 1 : 0.4,
                transition: "opacity .6s ease",
                cursor: "pointer",
                boxShadow: "0 0 0 1px rgba(0,0,0,0.2)",
              }}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

export default SampleSlideshow;
