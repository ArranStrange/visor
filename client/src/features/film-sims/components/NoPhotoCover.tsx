import { Box, Typography } from "@mui/material";
import AddAPhotoOutlinedIcon from "@mui/icons-material/AddAPhotoOutlined";
import {
  filmSimulationLabel,
  specRows,
  type SpecSheetSettings,
} from "../utils/specSheet";

interface NoPhotoCoverProps {
  settings?: SpecSheetSettings | null;
  /** The viewer made this recipe: nudge them to add a sample instead. */
  isOwner?: boolean;
}

const fill = {
  position: "absolute",
  inset: 0,
  bgcolor: "#151515",
  color: "rgba(255, 255, 255, 0.92)",
} as const;

/**
 * What a film sim card shows when it has no sample photo: the recipe itself,
 * laid out like the camera's menu. Only when there are no settings to show
 * either does the creator get a prompt to add a photo instead.
 */
export default function NoPhotoCover({ settings, isOwner }: NoPhotoCoverProps) {
  const simulation = filmSimulationLabel(settings?.filmSimulation);
  const rows = specRows(settings);
  const hasSettings = Boolean(simulation) || rows.length > 0;

  // Nothing to print: the creator is asked for a photo; anyone else (a
  // preview link) is told there isn't one yet.
  if (!hasSettings) {
    return (
      <Box
        data-testid="no-photo-add-prompt"
        sx={{
          ...fill,
          m: "6px",
          border: "1px dashed rgba(255, 255, 255, 0.3)",
          borderRadius: "10px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
        }}
      >
        <AddAPhotoOutlinedIcon sx={{ fontSize: 28, opacity: 0.8 }} />
        <Typography sx={{ fontSize: 13, opacity: 0.8 }}>
          {isOwner ? "Add a photo" : "No photo yet"}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      data-testid="no-photo-spec-sheet"
      sx={{
        ...fill,
        px: { xs: 1.5, sm: 2 },
        // Clear the badges along the top (Draft, camera fit) and, on
        // phones, the title that always shows along the foot.
        pt: "58px",
        pb: { xs: "44px", sm: 2 },
        overflow: "hidden",
      }}
    >
      {simulation && (
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            opacity: 0.65,
            mb: 1,
          }}
        >
          {simulation}
        </Typography>
      )}
      {rows.map((row) => (
        <Box
          key={row.label}
          sx={{
            // Detail rows only fit from tablet width up.
            display: row.detail ? { xs: "none", sm: "flex" } : "flex",
            justifyContent: "space-between",
            gap: 1,
            py: { xs: 0.375, sm: 0.5 },
            fontSize: { xs: 11, sm: 12 },
            borderBottom: "0.5px solid rgba(255, 255, 255, 0.12)",
          }}
        >
          <Box component="span" sx={{ opacity: 0.6 }}>
            {row.label}
          </Box>
          <Box
            component="span"
            sx={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.value}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
