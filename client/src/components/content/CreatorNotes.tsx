import React from "react";
import { Box, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { sectionTitleSx } from "./SampleImages";

interface Creator {
  id: string;
  username: string;
  avatar?: string;
}

interface CreatorNotesProps {
  title?: string;
  notes?: string;
  /** Kept for callers; empty notes now hide the section. */
  emptyFallback?: string;
  creator?: Creator;
  boldTitle?: boolean;
  bodyVariant?: "body1" | "body2";
  sx?: SxProps<Theme>;
}

/**
 * The creator's own words, set open as a short passage with a rule down the
 * side, like a sidebar in a magazine. Hidden when there are none: the byline
 * already sits in the opener.
 */
const CreatorNotes: React.FC<CreatorNotesProps> = ({
  title = "From the creator",
  notes,
  creator,
  sx,
}) => {
  if (!notes?.trim()) return null;

  return (
    <Box component="section" sx={[{ my: { xs: 6, md: 8 } }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Typography component="h2" sx={{ ...sectionTitleSx, mb: 2 }}>
        {title}
      </Typography>
      <Box
        component="blockquote"
        sx={{
          m: 0,
          pl: { xs: 2, md: 2.5 },
          borderLeft: 2,
          borderColor: "text.primary",
          maxWidth: 680,
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: "1.0625rem", md: "1.1875rem" },
            lineHeight: 1.6,
            whiteSpace: "pre-line",
          }}
        >
          {notes}
        </Typography>
        {creator && (
          <Typography
            component="footer"
            sx={{ mt: 1.5, color: "text.secondary", fontSize: "0.875rem" }}
          >
            {creator.username}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default CreatorNotes;
