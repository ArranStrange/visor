import React from "react";
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Popover,
  TextField,
  Tooltip,
  useMediaQuery,
  useTheme,
  type PopperProps,
} from "@mui/material";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import CheckIcon from "@mui/icons-material/Check";
import {
  FUJIFILM_CAMERAS,
  normalizeCameraName,
  type FujifilmCamera,
} from "@/constants/fujifilmCameras";
import { getSensorByKey } from "@/features/film-sims/utils/fujifilmSensors";
import { useCamera } from "@/context/CameraContext";

/**
 * Picker for the bodies the app personalises for. The button opens straight
 * onto the camera list: tick every body you shoot, untick to remove. The
 * first one picked is the primary camera.
 *
 * Selection is constrained to the catalogue rather than free text (unlike the
 * profile's "cameras I own" field): these values drive sensor filtering and
 * compatibility verdicts, so a name that resolves to nothing would silently
 * turn those features off. Matching is tolerant of how the name is written —
 * "xt30ii" and "Fujifilm X-T30 II" both find the same body.
 */

const matchesQuery = (camera: FujifilmCamera, query: string) => {
  const normalizedQuery = normalizeCameraName(query);
  if (!normalizedQuery) return true;
  return normalizeCameraName(camera.name).includes(normalizedQuery);
};

// The list sits in the popover itself rather than floating under the field,
// so opening the picker is opening the list.
const InlineList = ({ children }: PopperProps) => (
  <div>{typeof children === "function" ? null : children}</div>
);

const PrimaryCameraPicker: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { camera, cameras, setCameras, toggleCamera } = useCamera();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const open = Boolean(anchorEl);
  const label = camera
    ? cameras.length > 1
      ? `${camera.name} +${cameras.length - 1}`
      : camera.name
    : "Set camera";
  const names = cameras.map((body) => body.name).join(", ");

  return (
    <>
      <Tooltip
        title={
          camera
            ? `Showing what fits your ${names}`
            : "Pick your camera to see what fits it"
        }
      >
        <Button
          data-testid="primary-camera-picker"
          size="small"
          color={camera ? "inherit" : "primary"}
          variant={camera ? "text" : "outlined"}
          startIcon={<PhotoCameraIcon fontSize="small" />}
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-label={camera ? `Your cameras: ${names}` : "Set your camera"}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            // The unset state is a nudge, not an alarm: it reads as a quiet
            // suggestion until the user has told us what they shoot.
            color: camera ? "text.secondary" : "primary.main",
            minWidth: 0,
            "& .MuiButton-startIcon": { mr: isMobile ? 0 : 0.75 },
          }}
        >
          {!isMobile && label}
        </Button>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        slotProps={{
          paper: { sx: { width: 300, maxWidth: "calc(100vw - 24px)" } },
        }}
      >
        <Box sx={{ p: 1.5, backgroundColor: "background.paper" }}>
          <Autocomplete
            multiple
            open
            disablePortal
            disableCloseOnSelect
            // Ticks live in the list; the field is for searching.
            renderValue={() => null}
            options={FUJIFILM_CAMERAS}
            value={cameras}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, selected) =>
              option.name === selected.name
            }
            groupBy={(option) => option.sensorKey}
            filterOptions={(options, state) =>
              options.filter((option) => matchesQuery(option, state.inputValue))
            }
            onChange={(_, selected) =>
              setCameras(selected.map((body) => body.name))
            }
            slots={{ popper: InlineList }}
            slotProps={{
              paper: {
                elevation: 0,
                sx: { mt: 1, bgcolor: "transparent", backgroundImage: "none" },
              },
              listbox: { sx: { maxHeight: 340, py: 0 } },
            }}
            renderGroup={(params) => (
              <li key={params.key}>
                <Box
                  component="div"
                  sx={{
                    px: 1.5,
                    pt: 1.25,
                    pb: 0.5,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "text.secondary",
                  }}
                >
                  {getSensorByKey(params.group)?.label ?? params.group}
                </Box>
                <Box component="ul" sx={{ p: 0 }}>
                  {params.children}
                </Box>
              </li>
            )}
            renderOption={({ key, ...props }, option, { selected }) => (
              <Box
                component="li"
                key={key}
                {...props}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderRadius: 1.5,
                  mx: 0.5,
                }}
              >
                {option.name}
                {selected && (
                  <CheckIcon
                    fontSize="small"
                    sx={{ color: "primary.main", ml: "auto" }}
                  />
                )}
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                // A phone keyboard would cover the list it was opened for.
                autoFocus={!isMobile}
                size="small"
                placeholder={
                  camera ? "Add another camera" : "Search Fujifilm bodies"
                }
              />
            )}
          />

          {cameras.length > 0 && (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 0.75,
                pt: 1.5,
                mt: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              {cameras.map((body, index) => (
                <Chip
                  key={body.name}
                  size="small"
                  label={
                    index === 0 && cameras.length > 1
                      ? `${body.name} · main`
                      : body.name
                  }
                  onDelete={() => toggleCamera(body.name)}
                  aria-label={`Remove ${body.name}`}
                />
              ))}
            </Box>
          )}
        </Box>
      </Popover>
    </>
  );
};

export default PrimaryCameraPicker;
