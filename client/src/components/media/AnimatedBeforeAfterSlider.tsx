import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
} from "react";
import { Box, useMediaQuery } from "@mui/material";

interface AnimatedBeforeAfterSliderProps {
  beforeImage?: string;
  afterImage?: string;
  beforeImageSrcSet?: string;
  afterImageSrcSet?: string;
  sizes?: string;
  loading?: "lazy" | "eager";
  height?: number;
  isMobile?: boolean;
  isHovered?: boolean;
  /** What the photos show, e.g. the preset title; used in the alt text. */
  label?: string;
}

// A soft-edged sweep: the before image is revealed through a feathered
// mask that travels across the photo, like light passing over it.
const SWEEP_DURATION = 1100;
// How long the before image holds once fully revealed.
const HOLD_DURATION = 900;
// Pause on the "after" image between sweeps, so the loop reads as a
// deliberate peek rather than a strobe.
const REST_DURATION = 600;
// Leaving the card eases the before image away faster than a full sweep.
const LEAVE_DURATION = 400;
// Width of the soft edge, as a share of the photo's width.
const FEATHER = 20;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// 0 shows only the after image, 1 only the before. The feathered edge starts
// fully off the left and ends fully off the right, so neither end leaves a
// sliver of the other photo.
const sweepMask = (progress: number) => {
  const edge = progress * (100 + 2 * FEATHER) - FEATHER;
  return `linear-gradient(to right, #000 ${edge - FEATHER}%, transparent ${
    edge + FEATHER
  }%)`;
};

const applyMask = (node: HTMLElement | null, progress: number) => {
  if (!node) return;
  const mask = sweepMask(progress);
  node.style.maskImage = mask;
  node.style.setProperty("-webkit-mask-image", mask);
};

const AnimatedBeforeAfterSlider: React.FC<AnimatedBeforeAfterSliderProps> =
  memo(
    ({
      beforeImage,
      afterImage,
      beforeImageSrcSet,
      afterImageSrcSet,
      sizes,
      loading = "lazy",
      height,
      isMobile = false,
      isHovered: externalIsHovered,
      label,
    }) => {
      const [internalHovered, setInternalHovered] = useState(false);
      // Which photo the sweep is heading to. The mask itself is animated
      // outside React (one rAF clock writing straight to the element), so a
      // sweep costs no re-renders and can't stutter on one.
      const [showBefore, setShowBefore] = useState(false);
      const [leaving, setLeaving] = useState(false);
      const beforeNode = useRef<HTMLImageElement | null>(null);
      const progress = useRef(0);
      const [afterImageLoaded, setAfterImageLoaded] = useState(false);
      const [beforeImageLoaded, setBeforeImageLoaded] = useState(false);
      const [beforeImageErrored, setBeforeImageErrored] = useState(false);
      const prefersReducedMotion = useMediaQuery(
        "(prefers-reduced-motion: reduce)"
      );

      const isHovered = useMemo(
        () =>
          externalIsHovered !== undefined ? externalIsHovered : internalHovered,
        [externalIsHovered, internalHovered]
      );

      // React's onLoad never fires for an image that is already complete
      // when the handler attaches — cached images on back-navigation,
      // grid remounts, and lazy images that finish before hydration. That
      // was the "hover randomly does nothing" bug: imagesReady stayed
      // false forever for exactly those cards. A callback ref checks
      // completeness at attach time; onLoad still covers the normal path.
      const attachLoadedCheck = useCallback(
        (setLoaded: (v: boolean) => void) =>
          (node: HTMLImageElement | null) => {
            if (node && node.complete && node.naturalWidth > 0) {
              setLoaded(true);
            }
          },
        []
      );
      const beforeLoadedCheck = useMemo(
        () => attachLoadedCheck(setBeforeImageLoaded),
        [attachLoadedCheck]
      );
      const beforeRef = useCallback(
        (node: HTMLImageElement | null) => {
          beforeNode.current = node;
          // Start hidden, wherever the sweep last stood.
          applyMask(node, progress.current);
          beforeLoadedCheck(node);
        },
        [beforeLoadedCheck]
      );
      const afterRef = useMemo(
        () => attachLoadedCheck(setAfterImageLoaded),
        [attachLoadedCheck]
      );

      // The before image must never be native-lazy: it's fully clipped
      // until the animation runs, and Chromium defers lazy-loading of
      // hidden images indefinitely — a deadlock where the image only
      // unhides on hover and hover only animates once it loads. Instead
      // it mounts eagerly on the first hover and stays mounted, so the
      // first peek costs one fetch and every later one is instant.
      const [beforeArmed, setBeforeArmed] = useState(false);
      useEffect(() => {
        if (isHovered) setBeforeArmed(true);
      }, [isHovered]);

      // A broken before-image behaves like no before-image: the card
      // shows the after shot and hover does nothing, rather than waiting
      // forever on a load that already failed.
      const hasBeforeImage = !!beforeImage && !beforeImageErrored;
      const imagesReady =
        afterImageLoaded && (!hasBeforeImage || beforeImageLoaded);

      // The schedule: which photo to head for, and when.
      useEffect(() => {
        if (!hasBeforeImage || !imagesReady || !isHovered) {
          setLeaving(true);
          setShowBefore(false);
          return;
        }
        setLeaving(false);

        // Reduced motion: no sweep — hold the comparison while hovered.
        // On mobile "hovered" never ends (tap-to-reveal has no leave
        // event), so show the before briefly and swap back instead of
        // holding it forever.
        if (prefersReducedMotion && !isMobile) {
          setShowBefore(true);
          return () => setShowBefore(false);
        }

        let cancelled = false;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const at = (fn: () => void, ms: number) => {
          timers.push(
            setTimeout(() => {
              if (!cancelled) fn();
            }, ms)
          );
        };

        // Mobile: one-shot peek. The first tap reveals the before image
        // once (alongside the tag/creator overlays); the second tap
        // navigates. isHovered stays true until the overlays dismiss, so
        // a loop here would sweep forever while the user scrolls.
        //
        // Desktop: loop while hovered, so a pointer resting on the card
        // keeps seeing the comparison.
        const cycle = () => {
          setShowBefore(true);
          at(() => setShowBefore(false), SWEEP_DURATION + HOLD_DURATION);
          if (!isMobile) {
            at(
              cycle,
              SWEEP_DURATION + HOLD_DURATION + SWEEP_DURATION + REST_DURATION
            );
          }
        };
        cycle();

        return () => {
          cancelled = true;
          timers.forEach(clearTimeout);
          setShowBefore(false);
        };
      }, [
        isHovered,
        hasBeforeImage,
        imagesReady,
        prefersReducedMotion,
        isMobile,
      ]);

      // The motion: ease the mask from wherever it is to the target.
      useEffect(() => {
        const target = showBefore ? 1 : 0;
        const from = progress.current;
        if (from === target) return;
        if (prefersReducedMotion) {
          progress.current = target;
          applyMask(beforeNode.current, target);
          return;
        }
        const duration =
          (leaving ? LEAVE_DURATION : SWEEP_DURATION) * Math.abs(target - from);
        const ease = leaving ? easeOut : easeInOut;
        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
          const t = Math.min(1, (now - start) / duration);
          progress.current = from + (target - from) * ease(t);
          applyMask(beforeNode.current, progress.current);
          if (t < 1) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
      }, [showBefore, leaving, prefersReducedMotion]);

      const handleMouseEnter = useCallback(
        (e: React.MouseEvent) => {
          if (externalIsHovered === undefined) {
            e.stopPropagation();
            setInternalHovered(true);
          }
        },
        [externalIsHovered]
      );

      const handleMouseLeave = useCallback(
        (e: React.MouseEvent) => {
          if (externalIsHovered === undefined) {
            e.stopPropagation();
            setInternalHovered(false);
          }
        },
        [externalIsHovered]
      );

      return (
        <Box
          sx={{
            position: "relative",
            width: "100%",
            height: height || "100%",
            overflow: "hidden",
            borderRadius: height ? 2 : 0,
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <Box
            component="img"
            ref={afterRef}
            src={afterImage}
            srcSet={afterImageSrcSet}
            sizes={afterImageSrcSet ? sizes : undefined}
            loading={loading}
            alt={label ? `${label}, after` : "After"}
            onLoad={() => setAfterImageLoaded(true)}
            sx={{
              position: "absolute",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              top: 0,
              left: 0,
            }}
          />

          {!!beforeImage && beforeArmed && (
            <Box
              component="img"
              ref={beforeRef}
              src={beforeImage}
              srcSet={beforeImageSrcSet}
              sizes={beforeImageSrcSet ? sizes : undefined}
              loading="eager"
              alt={label ? `${label}, before` : "Before"}
              data-reveal={showBefore ? "before" : "after"}
              onLoad={() => setBeforeImageLoaded(true)}
              onError={() => setBeforeImageErrored(true)}
              sx={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                top: 0,
                left: 0,
                willChange: "mask-image",
              }}
            />
          )}
        </Box>
      );
    }
  );

AnimatedBeforeAfterSlider.displayName = "AnimatedBeforeAfterSlider";

export default AnimatedBeforeAfterSlider;
