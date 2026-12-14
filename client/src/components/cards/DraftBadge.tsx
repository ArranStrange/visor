import { Typography } from "@mui/material";

const draftBadgeStyles = {
  px: 1,
  py: 0.25,
  borderRadius: "6px",
  bgcolor: "rgba(0, 0, 0, 0.6)",
  color: "common.white",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  lineHeight: 1.6,
  backdropFilter: "blur(6px)",
} as const;

/**
 * Marks a card as a draft. Always shown, unlike the hover-revealed chips: a
 * draft should never be mistaken for a published recipe. Only a draft's
 * creator is ever sent one, so nobody else sees it.
 */
export default function DraftBadge() {
  return (
    <Typography
      component="span"
      data-testid="film-sim-draft-badge"
      sx={draftBadgeStyles}
    >
      Draft
    </Typography>
  );
}
