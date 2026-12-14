import React from "react";
import {
  Container,
  Typography,
  Button,
  Box,
  CircularProgress,
  Alert,
} from "@mui/material";
import { ApolloError, useMutation } from "@apollo/client";
import { useNavigate } from "react-router-dom";

import PresetUploadForm from "@/features/presets/components/PresetUploadForm";
import { usePresetUploadForm } from "@/features/presets/hooks/usePresetUploadForm";
import {
  buildSettingsForBackend,
  buildToneCurveForBackend,
} from "@/features/presets/utils/presetSettingsTransform";
import { uploadXmpToCloudinary } from "@/features/presets/utils/presetUploadUtils";
import {
  UPLOAD_PRESET,
  type UploadPresetMutationData,
  type UploadPresetMutationVariables,
} from "@/features/presets/graphql/presets";
import { getErrorMessage } from "../utils/errorHandling";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

const UploadPreset: React.FC = () => {
  useDocumentMeta({ title: "Upload a preset" });
  const navigate = useNavigate();
  const [uploadPreset] = useMutation<
    UploadPresetMutationData,
    UploadPresetMutationVariables
  >(UPLOAD_PRESET);

  const {
    formState,
    error,
    setError,
    fileError,
    setFileError,
    isUploading,
    handleTagKeyDown,
    handleBeforeImageChange,
    handleAfterImageChange,
    handleSettingsParsed,
    updateTitle,
    updateDescription,
    updateTagInput,
    removeTag,
    updateNotes,
  } = usePresetUploadForm();

  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    return save(false);
  };

  /**
   * Publishes, or saves a draft only you can see. A draft needs the .xmp and
   * a title; tags and photos can come later, before it's published.
   */
  const save = async (asDraft: boolean) => {
    if (!formState.parsedSettings) {
      setError("Please upload an XMP file first");
      return;
    }

    if (!formState.title.trim()) {
      setError("Title is required");
      return;
    }

    if (!asDraft && formState.tags.length === 0) {
      setError("At least one tag is required");
      return;
    }

    if (
      !asDraft &&
      (!formState.uploadedBeforeImage || !formState.uploadedAfterImage)
    ) {
      setError("Both before and after images are required");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const settings = buildSettingsForBackend(formState.parsedSettings);
      const toneCurve = buildToneCurveForBackend(formState.parsedSettings);

      const { colorGrading, ...settingsWithoutColorGrading } = settings;

      // Store the original .xmp so settings can always be re-derived.
      let xmpUrl: string | null = null;
      if (formState.xmpFile) {
        try {
          xmpUrl = await uploadXmpToCloudinary(formState.xmpFile);
        } catch (error) {
          console.error("Error uploading XMP file:", error);
        }
      }

      const result = await uploadPreset({
        variables: {
          title: formState.title,
          description: formState.description,
          settings: settingsWithoutColorGrading,
          toneCurve,
          colorGrading,
          notes: formState.notes,
          tags: formState.tags.map((tag) => tag.toLowerCase()),
          beforeImage: formState.uploadedBeforeImage ?? undefined,
          afterImage: formState.uploadedAfterImage ?? undefined,
          sampleImages: [],
          xmpUrl,
          ...(asDraft ? { isPublic: false } : {}),
        },
      });

      if (result.errors) {
        throw new ApolloError({ graphQLErrors: result.errors });
      }

      if (!result.data?.uploadPreset) {
        throw new Error("Failed to upload preset: No data returned");
      }

      navigate(`/preset/${result.data.uploadPreset.slug}`);
    } catch (error) {
      console.error("Error uploading:", error);
      setError(getErrorMessage(error, "Failed to upload preset"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isUploading || isSubmitting;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ py: { xs: 2, md: 3 } }}>
        <Typography variant="h4" gutterBottom>
          Upload Preset
        </Typography>

        <form onSubmit={handleSubmit}>
          <Box sx={{ mt: 3 }}>
            <PresetUploadForm
              title={formState.title}
              description={formState.description}
              tags={formState.tags}
              tagInput={formState.tagInput}
              beforeImage={formState.beforeImage}
              afterImage={formState.afterImage}
              notes={formState.notes}
              parsedSettings={formState.parsedSettings}
              onTitleChange={updateTitle}
              onDescriptionChange={updateDescription}
              onTagInputChange={updateTagInput}
              onTagKeyDown={handleTagKeyDown}
              onRemoveTag={removeTag}
              onBeforeImageChange={handleBeforeImageChange}
              onAfterImageChange={handleAfterImageChange}
              onNotesChange={updateNotes}
              onSettingsParsed={handleSettingsParsed}
            />

            {(error || fileError) && (
              <Alert
                severity="error"
                sx={{ mt: 3 }}
                onClose={() => {
                  setError(null);
                  setFileError(null);
                }}
              >
                {error || fileError}
              </Alert>
            )}

            <Box
              sx={{
                mt: 4,
                display: "flex",
                justifyContent: "flex-end",
                gap: 1.5,
              }}
            >
              <Button
                variant="outlined"
                color="inherit"
                disabled={isLoading || !formState.title.trim()}
                onClick={() => save(true)}
                data-cy="preset-draft-button"
              >
                Save as draft
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={isLoading}
                startIcon={isLoading ? <CircularProgress size={20} /> : null}
                data-cy="preset-submit-button"
              >
                {isLoading ? "Uploading..." : "Upload"}
              </Button>
            </Box>
          </Box>
        </form>
      </Box>
    </Container>
  );
};

export default UploadPreset;
