import React from "react";
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ToneCurve from "@/features/settings/components/ToneCurve";
import ColorGradingWheels from "@/features/settings/components/ColorGradingWheels";
import ColorMixerSection from "@/features/settings/components/ColorMixerSection";
import { ParsedSettings } from "@/types/xmpSettings";
import { normalizeToneCurve } from "@/features/settings/utils/xmp-parser";
import { SectionConfig, SettingConfig } from "@/constants/xmpSettingsConfig";

interface XmpSettingsAccordionProps {
  section: SectionConfig;
  settings: ParsedSettings;
  getNestedValue: (obj: unknown, path: string) => unknown;
  renderSettingRow: (
    label: string,
    value: unknown,
    spectrum?: string,
    key?: string
  ) => React.ReactNode;
  /** Show as an open recipe card instead of a folded accordion. */
  open?: boolean;
}

const XmpSettingsAccordion: React.FC<XmpSettingsAccordionProps> = ({
  section,
  settings,
  getNestedValue,
  renderSettingRow,
  open = false,
}) => {
  const renderSettings = (settingsList: SettingConfig[], basePath?: string) => {
    return settingsList.map(({ key, label, spectrum, path, divider = 1 }) => {
      const fullPath = path
        ? `${path}.${key}`
        : basePath
          ? `${basePath}.${key}`
          : key;
      const value = Number(getNestedValue(settings, fullPath) || 0);
      const processedValue = divider !== 1 ? value / divider : value;

      return renderSettingRow(label, processedValue, spectrum, key);
    });
  };

  const renderSubsections = () => {
    if (!section.subsections) return null;

    return section.subsections.map((subsection, index) => (
      <Box key={index}>
        <Typography
          variant="subtitle2"
          color="text.secondary"
          gutterBottom
          sx={{ mt: index > 0 ? 2 : 0 }}
        >
          {subsection.title}
        </Typography>
        {renderSettings(subsection.settings)}
      </Box>
    ));
  };

  const renderSpecialContent = () => {
    switch (section.title) {
      case "Tone Curve": {
        const curves = {
          rgb: normalizeToneCurve(settings.toneCurve?.rgb, "sampled"),
          red: normalizeToneCurve(settings.toneCurve?.red, "sampled"),
          green: normalizeToneCurve(settings.toneCurve?.green, "sampled"),
          blue: normalizeToneCurve(settings.toneCurve?.blue, "sampled"),
        };
        // In the recipe, a straight line says nothing: show "Left as shot".
        const straight = Object.values(curves).every((points) =>
          points.every((y, i) => y === [0, 64, 128, 192, 255][i])
        );
        if (open && straight) return null;
        return <ToneCurve curves={curves} />;
      }

      case "Color":
        return (
          <Box>
            <Typography variant="body2" gutterBottom>
              White Balance: {settings.whiteBalance || "Custom"}
            </Typography>
            {section.settings && renderSettings(section.settings)}
            <ColorMixerSection
              settings={settings}
              getNestedValue={getNestedValue}
              renderSettingRow={renderSettingRow}
            />
          </Box>
        );

      case "Color Grading":
        return (
          <ColorGradingWheels
            shadowHue={settings.colorGrading?.shadowHue || 0}
            shadowSat={settings.colorGrading?.shadowSat || 0}
            shadowLuminance={settings.colorGrading?.shadowLuminance || 0}
            midtoneHue={settings.colorGrading?.midtoneHue || 0}
            midtoneSat={settings.colorGrading?.midtoneSat || 0}
            midtoneLuminance={settings.colorGrading?.midtoneLuminance || 0}
            highlightHue={settings.colorGrading?.highlightHue || 0}
            highlightSat={settings.colorGrading?.highlightSat || 0}
            highlightLuminance={settings.colorGrading?.highlightLuminance || 0}
            blending={settings.colorGrading?.blending || 50}
            balance={settings.colorGrading?.balance || 0}
          />
        );

      case "Metadata":
        return (
          <Box>
            <Typography variant="body2" color="text.secondary">
              Rating: {settings.metadata?.rating || "None"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Label: {settings.metadata?.label || "None"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Creator: {settings.metadata?.creator || "Unknown"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Date Created: {settings.metadata?.dateCreated || "Unknown"}
            </Typography>
          </Box>
        );

      case "Camera & Profile":
        return (
          <Box>
            <Typography variant="body2" color="text.secondary">
              Process Version: {settings.version || "Unknown"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Camera Profile: {settings.cameraProfile || "Unknown"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Profile Name: {settings.profileName || "Unknown"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              White Balance: {settings.whiteBalance || "Unknown"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Look Table: {settings.lookTableName || "None"}
            </Typography>
          </Box>
        );

      case "Lens Corrections":
        return (
          <Box>
            {section.settings && renderSettings(section.settings)}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Profile: {settings.lensCorrections?.lensProfileName || "None"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Perspective:{" "}
              {settings.lensCorrections?.perspectiveUpright || "None"}
            </Typography>
          </Box>
        );

      case "Vignette":
        return (
          <Box>
            {section.settings && renderSettings(section.settings)}
            <Typography variant="body2" color="text.secondary">
              Post-Crop Vignette Style:{" "}
              {settings.effects?.postCropVignetteStyle || "None"}
            </Typography>
          </Box>
        );

      case "Crop & Orientation":
        return (
          <Box>
            {renderSubsections()}
            <Typography variant="body2" color="text.secondary">
              Constrain to Warp:{" "}
              {settings.crop?.cropConstrainToWarp ? "Yes" : "No"}
            </Typography>
            <Typography
              variant="subtitle2"
              color="text.secondary"
              gutterBottom
              sx={{ mt: 2 }}
            >
              Orientation
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {settings.orientation || "None"}
            </Typography>
          </Box>
        );

      default:
        return section.subsections
          ? renderSubsections()
          : section.settings
            ? renderSettings(section.settings)
            : null;
    }
  };

  if (open) {
    return (
      <Box
        component="section"
        sx={{ pt: 2, borderTop: 1, borderColor: "divider", minWidth: 0 }}
      >
        <Typography
          component="h3"
          sx={{ fontWeight: 700, fontSize: "1.0625rem", mb: 1.5 }}
        >
          {section.title}
        </Typography>
        <Box
          sx={{
            "&:empty::after": {
              content: '"Left as shot"',
              color: "text.secondary",
              fontSize: "0.875rem",
            },
          }}
        >
          {renderSpecialContent()}
        </Box>
      </Box>
    );
  }

  return (
    <Accordion
      disableGutters
      elevation={0}
      sx={{
        backgroundColor: "transparent",
        borderTop: 1,
        borderColor: "divider",
        borderRadius: "0 !important",
        "&::before": { display: "none" },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 0 }}>
        <Typography sx={{ fontWeight: 600, fontSize: "1rem" }}>
          {section.title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0, pb: 3 }}>
        {renderSpecialContent()}
      </AccordionDetails>
    </Accordion>
  );
};

export default XmpSettingsAccordion;
