import React, { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { optimizeImageUrl } from "@/utils/cloudinary";

const MAX_PHOTOS = 6;
const STEP_MS = 1400;
/** How far a finger has to travel sideways to count as a swipe. */
const SWIPE_PX = 36;

interface HoverPhotoCycleProps {
  /** Photo URLs; the first is the cover, already shown by the card. */
  photos: string[];
  alt: string;
  /** True while the card is hovered (desktop only). */
  active: boolean;
  /** Touch screens: swipe through the photos instead of hovering. */
  swipeable?: boolean;
}

/**
 * For a look with several photos: story-style bars along the top, and the
 * photos in turn over the cover. On desktop they cross-fade while the card
 * is hovered; on phones a sideways swipe steps through them (a tap still
 * opens the look, and vertical scrolling is left alone). The extra photos
 * only load once the card is first hovered or touched.
 */
const HoverPhotoCycle: React.FC<HoverPhotoCycleProps> = ({
  photos,
  alt,
  active,
  swipeable = false,
}) => {
  const shown = photos.slice(0, MAX_PHOTOS);
  const [step, setStep] = useState(0);
  const [swipeIndex, setSwipeIndex] = useState(0);
  const [armed, setArmed] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const justSwiped = useRef(false);

  // Load the extra photos from the first hover on, and keep them.
  if (active && !armed) setArmed(true);
  const index = swipeable ? swipeIndex : active ? step % shown.length : 0;

  useEffect(() => {
    if (!active || swipeable) return;
    const timer = setInterval(() => setStep((s) => s + 1), STEP_MS);
    return () => {
      clearInterval(timer);
      setStep(0);
    };
  }, [active, swipeable]);

  if (shown.length < 2) return null;

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
    setArmed(true);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    justSwiped.current = true;
    setSwipeIndex((i) =>
      Math.min(shown.length - 1, Math.max(0, i + (dx < 0 ? 1 : -1)))
    );
  };

  // A swipe can end in a click on some browsers; it mustn't open the look.
  const onClickCapture = (e: React.MouseEvent) => {
    if (justSwiped.current) {
      justSwiped.current = false;
      e.stopPropagation();
    }
  };

  return (
    <>
      {armed &&
        shown.slice(1).map((url, i) => (
          <Box
            key={url}
            component="img"
            src={optimizeImageUrl(url, 600) ?? url}
            alt={index === i + 1 ? alt : ""}
            aria-hidden={index !== i + 1}
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 1,
              opacity: index === i + 1 ? 1 : 0,
              transition: swipeable
                ? "opacity 0.25s ease"
                : "opacity 0.45s ease",
            }}
          />
        ))}
      {swipeable && (
        <Box
          aria-hidden
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onClickCapture={onClickCapture}
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            // Vertical scrolling stays with the page; sideways is ours.
            touchAction: "pan-y",
          }}
        />
      )}
      <Box
        // On phones the bars always show, as the hint that there's more
        // to swipe; on desktop they arrive with the rest on hover.
        className={swipeable ? undefined : "card-reveal"}
        aria-hidden
        sx={{
          position: "absolute",
          top: 8,
          left: 10,
          right: 10,
          display: "flex",
          gap: "3px",
          zIndex: 3,
          pointerEvents: "none",
        }}
      >
        {shown.map((url, i) => (
          <Box
            key={url}
            sx={{
              flex: 1,
              height: 2,
              borderRadius: 2,
              bgcolor: i === index ? "common.white" : "rgba(255,255,255,0.4)",
              boxShadow: "0 0 2px rgba(0,0,0,0.4)",
              transition: "background-color 0.3s ease",
            }}
          />
        ))}
      </Box>
    </>
  );
};

export default HoverPhotoCycle;
