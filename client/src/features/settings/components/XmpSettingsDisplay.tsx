import React from "react";
import { Box, Typography, useMediaQuery, useTheme } from "@mui/material";
import SettingSliderDisplay from "@/features/settings/components/SettingSliderDisplay";
import XmpSettingsAccordion from "@/features/settings/components/XmpSettingsAccordion";
import { ParsedSettings } from "@/types/xmpSettings";
import { XMP_SECTIONS } from "@/constants/xmpSettingsConfig";

interface XmpSettingsDisplayProps {
  settings: ParsedSettings;
  /**
   * "recipe": the sections people read first (Light, Color, Presence, Tone
   * Curve) laid open in two columns, showing only the sliders that moved;
   * the rest fold away under "More settings". "accordion" (the default, used
   * in forms and dialogs): every section folded.
   */
  layout?: "accordion" | "recipe";
}

const RECIPE_SECTIONS = ["Light", "Color", "Presence", "Tone Curve"];

const XmpSettingsDisplay: React.FC<XmpSettingsDisplayProps> = ({
  settings,
  layout = "accordion",
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const formatSettingValue = (value: unknown) => {
    if (value === undefined || value === null) return "0";
    const num = Number(value);
    if (isNaN(num)) return "0";
    if (Number.isInteger(num)) return num.toString();
    return num.toFixed(1);
  };

  // Render a setting row with consistent layout
  const renderSettingRow = (
    label: string,
    value: unknown,
    spectrum?: string,
    key?: string
  ) => (
    <Box
      key={key || label}
      sx={{
        display: "flex",
        alignItems: "center",
        mb: 1,
        flexDirection: isMobile ? "column" : "row",
        gap: isMobile ? 1 : 0,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minWidth: isMobile ? "auto" : 200,
          width: isMobile ? "100%" : "auto",
          mb: isMobile ? 0.5 : 0,
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ opacity: 0.7 }}
        >
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: "bold",
            color: "text.primary",
          }}
        >
          {formatSettingValue(value)}
        </Typography>
      </Box>
      <Box
        sx={{
          flex: 1,
          mx: isMobile ? 0 : 2,
          width: isMobile ? "100%" : "auto",
          minWidth: isMobile ? "auto" : 200,
        }}
      >
        <SettingSliderDisplay
          label={label}
          value={formatSettingValue(value)}
          spectrum={spectrum}
        />
      </Box>
    </Box>
  );

  // Helper function to safely access nested properties
  const getNestedValue = (obj: unknown, path: string): unknown => {
    return path.split(".").reduce<unknown>((current, key) => {
      if (!current || typeof current !== "object") return undefined;
      return (current as Record<string, unknown>)[key];
    }, obj);
  };

  // In the recipe, a slider left at zero is noise: show the ones that moved.
  const renderMovedRow = (
    label: string,
    value: unknown,
    spectrum?: string,
    key?: string
  ) => {
    const num = Number(value);
    if (!num) return null;
    return (
      <Box
        key={key || label}
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 7.5em) minmax(0, 1fr) 3.5em",
          alignItems: "center",
          columnGap: 1.5,
          py: 0.75,
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {label}
        </Typography>
        <SettingSliderDisplay
          label={label}
          value={formatSettingValue(value)}
          spectrum={spectrum}
        />
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            textAlign: "right",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {num > 0 ? "+" : ""}
          {formatSettingValue(value)}
        </Typography>
      </Box>
    );
  };

  if (layout === "recipe") {
    const open = XMP_SECTIONS.filter((s) => RECIPE_SECTIONS.includes(s.title));
    const folded = XMP_SECTIONS.filter(
      (s) => !RECIPE_SECTIONS.includes(s.title)
    );
    return (
      <Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0,1fr)", md: "repeat(2, minmax(0,1fr))" },
            columnGap: 5,
            rowGap: 3,
            mb: 4,
          }}
        >
          {open.map((section) => (
            <XmpSettingsAccordion
              key={section.title}
              open
              section={section}
              settings={settings}
              getNestedValue={getNestedValue}
              renderSettingRow={renderMovedRow}
            />
          ))}
        </Box>
        <Typography
          component="h3"
          sx={{ fontWeight: 700, fontSize: "1.0625rem", mb: 1 }}
        >
          More settings
        </Typography>
        {folded.map((section) => (
          <XmpSettingsAccordion
            key={section.title}
            section={section}
            settings={settings}
            getNestedValue={getNestedValue}
            renderSettingRow={renderSettingRow}
          />
        ))}
      </Box>
    );
  }

  return (
    <Box>
      {XMP_SECTIONS.map((section) => (
        <XmpSettingsAccordion
          key={section.title}
          section={section}
          settings={settings}
          getNestedValue={getNestedValue}
          renderSettingRow={renderSettingRow}
        />
      ))}
    </Box>
  );
};

export default XmpSettingsDisplay;
