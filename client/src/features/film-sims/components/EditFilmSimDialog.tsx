import React, { useState } from "react";
import VisibilitySwitch from "@/components/content/VisibilitySwitch";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  CircularProgress,
  Alert,
  Autocomplete,
} from "@mui/material";
import {
  SENSOR_LABELS,
  getSensorCompatibilityWarnings,
} from "@/features/film-sims/utils/fujifilmSensors";
import { useMutation } from "@apollo/client";
import {
  UPDATE_FILMSIM,
  type UpdateFilmSimMutationData,
  type UpdateFilmSimMutationVariables,
} from "@/features/film-sims/graphql/filmSims";

import { FilmSimData, useFilmSimForm } from "@/features/film-sims/hooks/useFilmSimForm";
import FilmSimSettingsForm from "@/features/film-sims/components/FilmSimSettingsForm";
import { getErrorMessage } from "@/utils/errorHandling";

interface EditFilmSimDialogProps {
  open: boolean;
  onClose: () => void;
  filmSim: FilmSimData;
  onSave?: (
    updatedData: NonNullable<UpdateFilmSimMutationData["updateFilmSim"]>
  ) => void;
  onSuccess?: () => void;
}

const EditFilmSimDialog: React.FC<EditFilmSimDialogProps> = ({
  open,
  onClose,
  filmSim,
  onSave,
  onSuccess,
}) => {
  const [updateFilmSim, { loading: updating, error }] = useMutation<
    UpdateFilmSimMutationData,
    UpdateFilmSimMutationVariables
  >(UPDATE_FILMSIM);

  const { formData, handleInputChange, createUpdateInput } =
    useFilmSimForm(filmSim);
  const wasVisible = filmSim?.isPublic !== false;
  const [visible, setVisible] = useState(wasVisible);

  if (!filmSim || !filmSim.id) {
    return null;
  }

  const handleSave = async () => {
    try {
      if (!filmSim?.id) {
        console.error("No film simulation ID available");
        return;
      }

      const updateInput = {
        ...createUpdateInput(),
        // Sent only when changed, so an ordinary edit never touches it.
        ...(visible !== wasVisible ? { isPublic: visible } : {}),
      };

      const result = await updateFilmSim({
        variables: {
          id: filmSim.id,
          input: updateInput,
        },
      });

      if (result.data?.updateFilmSim) {
        onSave?.(result.data.updateFilmSim);
        onSuccess?.();
        onClose();
      }
    } catch (err) {
      console.error("Error updating film simulation:", err);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      fullScreen={window.innerWidth < 768}
      PaperProps={{
        sx: {
          backgroundColor: "background.paper",
          maxHeight: window.innerWidth < 768 ? "100vh" : "90vh",
          height: window.innerWidth < 768 ? "100vh" : "auto",
        },
      }}
    >
      <DialogTitle>Edit Film Simulation</DialogTitle>
      <DialogContent sx={{ overflowY: "auto", pb: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Error updating film simulation: {getErrorMessage(error)}
          </Alert>
        )}
        <Box component="form" sx={{ mt: 2 }}>
          <Stack spacing={3}>
            <VisibilitySwitch visible={visible} onChange={setVisible} />
            <TextField
              label="Name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              fullWidth
              required
            />

            <TextField
              label="Description"
              multiline
              minRows={3}
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              fullWidth
            />

            <TextField
              label="Creator Notes"
              multiline
              minRows={3}
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              fullWidth
            />

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Tags (comma-separated)
              </Typography>
              <TextField
                fullWidth
                value={formData.tags}
                onChange={(e) => handleInputChange("tags", e.target.value)}
                placeholder="e.g., portrait, landscape, street"
                disabled
                helperText="Tag editing is not available in this version"
              />
            </Box>

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Compatible Sensors
              </Typography>
              <Autocomplete
                multiple
                options={SENSOR_LABELS}
                value={formData.compatibleSensors}
                onChange={(_, value) =>
                  handleInputChange("compatibleSensors", value)
                }
                renderInput={(params) => (
                  <TextField {...params} placeholder="e.g. X-Trans IV" />
                )}
              />
              {getSensorCompatibilityWarnings(
                formData.compatibleSensors,
                formData.settings
              ).map((warning) => (
                <Alert key={warning} severity="warning" sx={{ mt: 1 }}>
                  {warning}
                </Alert>
              ))}
            </Box>

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Film Simulation Type</InputLabel>
              <Select defaultValue={filmSim.type || "custom-recipe"} disabled>
                <MenuItem value="custom-recipe">Custom Recipe</MenuItem>
                <MenuItem value="fujifilm-native">Fujifilm Native</MenuItem>
              </Select>
            </FormControl>

            <FilmSimSettingsForm
              settings={formData.settings}
              onSettingChange={handleInputChange}
            />
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, pb: window.innerWidth < 768 ? 4 : 2 }}>
        <Button onClick={onClose} disabled={updating}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={updating}
          startIcon={updating ? <CircularProgress size={20} /> : null}
        >
          {updating ? "Saving..." : "Save Changes"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditFilmSimDialog;
