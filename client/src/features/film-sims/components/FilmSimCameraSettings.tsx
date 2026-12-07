import React from "react";
import { Box, Typography } from "@mui/material";
import WhiteBalanceGrid from "@/features/film-sims/components/WhiteBalanceGrid";
import { sectionTitleSx } from "@/components/content/SampleImages";
import type { FilmSimSettings } from "@/features/film-sims/types/filmSim";
import {
  FILM_SIMULATION_OPTIONS,
  WHITE_BALANCE_OPTIONS,
  GRAIN_EFFECT_OPTIONS,
  COLOR_CHROME_EFFECT_OPTIONS,
  COLOR_CHROME_FX_BLUE_OPTIONS,
} from "@/features/film-sims/utils/filmSimSettings";

interface FilmSimCameraSettingsProps {
  settings?: Partial<FilmSimSettings>;
}

const labelFor = (
  options: { value: string | number | null; label: string }[],
  value: string | number | null | undefined
) => options.find((opt) => opt.value === value)?.label;

const formatSigned = (value: number) => (value > 0 ? `+${value}` : `${value}`);

const formatSettingValue = (value: string | number | null | undefined) => {
  if (value === undefined || value === null) return "N/A";
  // Numeric settings read as offsets from standard, as on-camera.
  if (typeof value === "number") return formatSigned(value);
  return value;
};

const FilmSimCameraSettings: React.FC<FilmSimCameraSettingsProps> = ({
  settings,
}) => {
  const settingsList = [
    {
      key: "filmSimulation",
      label: "Film Simulation",
      value:
        labelFor(FILM_SIMULATION_OPTIONS, settings?.filmSimulation) ??
        settings?.filmSimulation,
    },
    {
      key: "grainEffect",
      label: "Grain Effect",
      value:
        labelFor(GRAIN_EFFECT_OPTIONS, settings?.grainEffect) ??
        settings?.grainEffect,
    },
    {
      key: "colorChromeEffect",
      label: "Color Chrome Effect",
      value:
        labelFor(COLOR_CHROME_EFFECT_OPTIONS, settings?.colorChromeEffect) ??
        settings?.colorChromeEffect,
    },
    {
      key: "colorChromeFxBlue",
      label: "Color Chrome FX Blue",
      value:
        labelFor(COLOR_CHROME_FX_BLUE_OPTIONS, settings?.colorChromeFxBlue) ??
        settings?.colorChromeFxBlue,
    },
    {
      key: "dynamicRange",
      label: "Dynamic Range",
      // null encodes DR-Auto (the form's "Auto" option), not absence (#102).
      value:
        settings?.dynamicRange === null
          ? "Auto"
          : settings?.dynamicRange !== undefined
            ? `DR${settings.dynamicRange}`
            : undefined,
    },
    {
      key: "highlight",
      label: "Highlight Tone",
      value: settings?.highlight,
    },
    {
      key: "shadow",
      label: "Shadow Tone",
      value: settings?.shadow,
    },
    {
      key: "color",
      label: "Color",
      value: settings?.color,
    },
    {
      key: "sharpness",
      label: "Sharpness",
      value: settings?.sharpness,
    },
    {
      key: "noiseReduction",
      label: "Noise Reduction",
      value: settings?.noiseReduction,
    },
    {
      key: "clarity",
      label: "Clarity",
      value: settings?.clarity,
    },
  ];

  const whiteBalance = settings?.whiteBalance
    ? formatSettingValue(
        labelFor(WHITE_BALANCE_OPTIONS, settings.whiteBalance) ??
          settings.whiteBalance
      )
    : undefined;

  const row = (key: string, label: string, value: React.ReactNode) => (
    <Box
      key={key}
      sx={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 2,
        py: 1.25,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography color="text.secondary" sx={{ fontSize: "0.9375rem" }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: "1rem",
          fontVariantNumeric: "tabular-nums",
          textAlign: "right",
        }}
      >
        {value}
      </Typography>
    </Box>
  );

  // A recipe card to copy into the camera: settings in one column, white
  // balance (with a compact shift grid) in the other.
  return (
    <Box component="section" sx={{ my: { xs: 5, md: 7 } }}>
      <Typography component="h2" sx={{ ...sectionTitleSx, mb: 0.75 }}>
        The recipe
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2.5 }}>
        Set these in your camera&apos;s image quality menu.
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0,1fr)",
            md: "minmax(0,1.3fr) minmax(0,1fr)",
          },
          columnGap: 6,
          rowGap: 3,
        }}
      >
        <Box>
          {settingsList.map((setting) =>
            row(setting.key, setting.label, formatSettingValue(setting.value))
          )}
        </Box>
        <Box>
          {whiteBalance && row("whiteBalance", "White Balance", whiteBalance)}
          {settings?.wbShift &&
            row(
              "wbShift",
              "WB Shift",
              `R ${formatSigned(settings.wbShift.r)} · B ${formatSigned(
                settings.wbShift.b
              )}`
            )}
          {settings?.wbShift && (
            <Box
              sx={{
                pt: 2.5,
                borderTop: 1,
                borderColor: "divider",
                display: "flex",
                justifyContent: { xs: "center", md: "flex-start" },
                // The grid is drawn at a fixed size; shrink it to sit
                // quietly beside the settings.
                zoom: { xs: 0.85, md: 0.75 },
              }}
            >
              <WhiteBalanceGrid value={settings.wbShift} />
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default FilmSimCameraSettings;
