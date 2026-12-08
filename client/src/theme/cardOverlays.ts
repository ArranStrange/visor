import { SxProps, Theme } from "@mui/material/styles";

// Grid cards are a clean wall of photos: nothing sits on the photo until
// you hover it. Anything with the `card-reveal` class fades in on hover;
// the caption (title, creator, type) slides up from the foot.
//
// On touch screens there is no hover, so the caption's title always shows
// (a wall of unlabelled photos is hard to use on a phone), and the first
// tap reveals the rest: the creator line, Save and the compatibility chip.

export const cardRadius = { xs: "12px", sm: "16px" };

/** Inset from the card edge for overlay controls. */
const INSET = "10px";

/** Leaves room for the photo progress bars along the top edge. */
const TOP_INSET = "18px";

export const savePillStyles: SxProps<Theme> = {
  position: "absolute",
  top: TOP_INSET,
  right: INSET,
  zIndex: 10,
};

export const overlayTopLeftStyles: SxProps<Theme> = {
  position: "absolute",
  top: TOP_INSET,
  left: INSET,
  zIndex: 3,
  height: 32,
  display: "flex",
  alignItems: "center",
};

export const captionStyles: SxProps<Theme> = {
  position: "absolute",
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 2,
  px: { xs: 1.25, sm: 1.5 },
  pb: { xs: 1, sm: 1.5 },
  pt: { xs: 4, sm: 7 },
  background: (theme) => theme.palette.overlay.scrimRamp,
  color: "common.white",
  // The caption itself lets clicks through to the card; the creator link
  // inside turns them back on.
  pointerEvents: "none",
};

const REVEAL_TRANSITION =
  "opacity 0.25s ease, transform 0.25s ease, max-height 0.25s ease";

const shown = { opacity: 1, transform: "none" };
// The compatibility chip sits as an icon; on hover it spells out its verdict.
const chipLabelShown = { maxWidth: 220, opacity: 1, pl: 0.5, pr: 1.25 };
const shownControls = { ...shown, pointerEvents: "auto" };

export const getCardHoverStyles = (showOptions: boolean) => ({
  "& .card-reveal, & .card-caption": {
    opacity: 0,
    transform: "translateY(6px)",
    transition: REVEAL_TRANSITION,
  },
  // A hidden Save pill must not take clicks meant for the photo.
  "& .card-reveal": { pointerEvents: "none" },
  "@media (prefers-reduced-motion: reduce)": {
    "& .card-reveal, & .card-caption": { transform: "none" },
  },
  "@media (hover: hover)": {
    "&:hover .compatibility-chip .MuiChip-label": chipLabelShown,
    "&:hover .card-caption": shown,
    "&:hover .card-reveal": shownControls,
  },
  "@media (hover: none)": {
    "& .compatibility-chip .MuiChip-label": showOptions ? chipLabelShown : {},
    "& .card-caption": shown,
    "& .card-caption-meta": { display: showOptions ? "flex" : "none" },
    "& .card-reveal": showOptions ? shownControls : {},
  },
});
