import type { SxProps, Theme } from "@mui/material";

/**
 * A home page section that fills the screen and is a scroll-snap stop, so
 * scrolling always lands on a whole section. 100svh (the viewport with the
 * mobile browser bars showing) keeps the bottom of a section reachable;
 * `always` stops a fast flick skipping a section. Snapping itself is
 * switched on by the home page (see useHomeScrollSnap).
 */
export const snapSectionSx = {
  height: "100svh",
  scrollSnapAlign: "start",
  scrollSnapStop: "always",
} as const satisfies SxProps<Theme>;

/** The small capitals above a home section's headline. */
export const homeKickerSx = {
  fontSize: "0.6875rem",
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
} as const satisfies SxProps<Theme>;
