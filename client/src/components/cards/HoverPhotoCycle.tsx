import React, { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { optimizeImageUrl } from "@/utils/cloudinary";

const MAX_PHOTOS = 6;
const STEP_MS = 1400;

interface HoverPhotoCycleProps {
  /** Photo URLs; the first is the cover, already shown by the card. */
  photos: string[];
  alt: string;
  /** True while the card is hovered (desktop only). */
  active: boolean;
}

/**
 * For a look with several photos: story-style bars along the top, and while
 * the card is hovered the photos cross-fade in turn over the cover. The extra
 * photos only load once the card is first hovered.
 */
const HoverPhotoCycle: React.FC<HoverPhotoCycleProps> = ({
  photos,
  alt,
  active,
}) => {
  const shown = photos.slice(0, MAX_PHOTOS);
  const [step, setStep] = useState(0);
  const [armed, setArmed] = useState(false);
  // Load the extra photos from the first hover on, and keep them.
  if (active && !armed) setArmed(true);
  const index = active ? step % shown.length : 0;

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setStep((s) => s + 1), STEP_MS);
    return () => {
      clearInterval(timer);
      setStep(0);
    };
  }, [active]);

  if (shown.length < 2) return null;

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
              transition: "opacity 0.45s ease",
            }}
          />
        ))}
      <Box
        className="card-reveal"
        aria-hidden
        sx={{
          position: "absolute",
          top: 8,
          left: 10,
          right: 10,
          display: "flex",
          gap: "3px",
          zIndex: 3,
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
              transition: "background-color 0.3s ease",
            }}
          />
        ))}
      </Box>
    </>
  );
};

export default HoverPhotoCycle;
