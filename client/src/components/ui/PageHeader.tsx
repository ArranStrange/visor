import React from "react";
import { Box, Typography } from "@mui/material";

interface PageHeaderProps {
  title: React.ReactNode;
  /** One line under the title, like a magazine standfirst. */
  standfirst?: React.ReactNode;
  /** Buttons or controls, set on the right (below the title on phones). */
  actions?: React.ReactNode;
  /** Small line above the title, e.g. a byline or a section name. */
  kicker?: React.ReactNode;
  /** Use h1 by default; pass "h2" when the page already has an h1. */
  component?: "h1" | "h2";
  mb?: number;
}

export const pageTitleSx = {
  fontWeight: 800,
  letterSpacing: "-0.03em",
  lineHeight: 1.02,
  fontSize: { xs: "2.25rem", sm: "2.75rem", md: "3.25rem" },
  textWrap: "balance",
  m: 0,
} as const;

/**
 * The one page heading used across Visor: a large tight title in the same
 * Inter weight as the home cover, an optional standfirst, and the page's
 * actions on the right. Gives every section the feel of a magazine section
 * opener.
 */
const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  standfirst,
  actions,
  kicker,
  component = "h1",
  mb = 4,
}) => (
  <Box
    component="header"
    sx={{
      display: "flex",
      flexDirection: { xs: "column", sm: "row" },
      alignItems: { xs: "flex-start", sm: "flex-end" },
      justifyContent: "space-between",
      gap: { xs: 2, sm: 3 },
      pt: { xs: 1, md: 2 },
      mb,
    }}
  >
    <Box sx={{ minWidth: 0 }}>
      {kicker && (
        <Typography
          component="div"
          sx={{ color: "text.secondary", fontSize: "0.875rem", mb: 1 }}
        >
          {kicker}
        </Typography>
      )}
      <Typography component={component} sx={pageTitleSx}>
        {title}
      </Typography>
      {standfirst && (
        <Typography
          sx={{
            mt: 1.25,
            color: "text.secondary",
            fontSize: { xs: "0.975rem", md: "1.0625rem" },
            lineHeight: 1.55,
            maxWidth: 640,
          }}
        >
          {standfirst}
        </Typography>
      )}
    </Box>
    {actions && (
      <Box
        sx={{
          display: "flex",
          gap: 1,
          flexWrap: "wrap",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        {actions}
      </Box>
    )}
  </Box>
);

export default PageHeader;
