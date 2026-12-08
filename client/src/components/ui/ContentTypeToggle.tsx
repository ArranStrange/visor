import React from "react";
import { ToggleButton, ToggleButtonGroup, Box, Tooltip } from "@mui/material";
import { useContentType } from "../../context/ContentTypeFilter";

import DashboardCustomizeIcon from "@mui/icons-material/DashboardCustomize";
import { CONTENT_TYPE_ICONS } from "./ContentTypeBadge";

const { preset: TuneIcon, filmsim: CameraRollIcon } = CONTENT_TYPE_ICONS;

interface ContentTypeToggleProps {
  /** Small, with no margins, for sitting beside a heading. */
  compact?: boolean;
}

const ContentTypeToggle: React.FC<ContentTypeToggleProps> = ({
  compact = false,
}) => {
  // Shuffle lives in the Sort menu ("Shuffled"), not beside this toggle.
  const { contentType, setContentType } = useContentType();

  const handleChange = (
    _: React.MouseEvent<HTMLElement>,
    newValue: "all" | "presets" | "films" | null
  ) => {
    if (newValue) setContentType(newValue);
  };

  const options = [
    { title: "All", value: "all", icon: <DashboardCustomizeIcon /> },
    { title: "Presets", value: "presets", icon: <TuneIcon /> },
    { title: "Film Sims", value: "films", icon: <CameraRollIcon /> },
  ] as const;

  return (
    <Box
      position="relative"
      display="flex"
      justifyContent="center"
      alignItems="center"
      mt={compact ? 0 : 2}
      mb={compact ? 0 : 2}
      flexShrink={0}
    >
      <ToggleButtonGroup
        value={contentType}
        exclusive
        onChange={handleChange}
        sx={{
          backgroundColor: "background.default",
          borderRadius: "999px",
          boxShadow: 1,
          p: compact ? 0.25 : 0.5,
          gap: compact ? 0.25 : 0.5,
        }}
      >
        {options.map(({ value, icon, title }) => (
          <Tooltip key={value} title={title} arrow>
            <ToggleButton
              value={value}
              aria-label={title}
              sx={{
                border: "none",
                borderRadius: "999px",
                textTransform: "none",
                px: compact ? 1.25 : 3,
                py: compact ? 0.5 : 1,
                "& svg": { fontSize: compact ? 18 : undefined },
                typography: "body2",
                fontWeight: "medium",
                color: (theme) =>
                  contentType === value
                    ? theme.palette.primary.contrastText
                    : theme.palette.text.primary,
                backgroundColor: (theme) =>
                  contentType === value
                    ? theme.palette.primary.main
                    : "transparent",
                "&:hover": {
                  backgroundColor: (theme) =>
                    contentType === value
                      ? theme.palette.primary.dark
                      : theme.palette.action.hover,
                },
              }}
            >
              {icon}
            </ToggleButton>
          </Tooltip>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
};

export default ContentTypeToggle;
