import { useState } from "react";
import { ApolloError, useMutation } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import {
  DELETE_PRESET,
  UPDATE_PRESET,
  GET_PRESET_BY_SLUG,
  type DeletePresetMutationData,
  type DeletePresetMutationVariables,
  type UpdatePresetInput,
  type UpdatePresetMutationData,
  type UpdatePresetMutationVariables,
} from "@/features/presets/graphql/presets";
import { useFeatured } from "@/hooks/useFeatured";
import { ParsedSettings } from "@/types/xmpSettings";
import { stripTypename } from "@/features/presets/utils/presetDetailUtils";
import { uploadXmpToCloudinary } from "@/features/presets/utils/presetUploadUtils";
import type { PresetDetail } from "@/types/graphql";
import { getErrorMessage } from "@/utils/errorHandling";

interface EditFormData {
  title: string;
  description: string;
  notes: string;
  tags: string;
  /** true: published; false: a draft only its creator sees. */
  visible: boolean;
}

export const usePresetOperations = (preset: PresetDetail) => {
  const navigate = useNavigate();
  const { togglePresetFeatured } = useFeatured();

  const [deletePreset, { loading: deletingPreset }] = useMutation<
    DeletePresetMutationData,
    DeletePresetMutationVariables
  >(DELETE_PRESET);
  const [updatePreset, { loading: updatingPreset }] = useMutation<
    UpdatePresetMutationData,
    UpdatePresetMutationVariables
  >(UPDATE_PRESET);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [parsedSettings, setParsedSettings] = useState<ParsedSettings | null>(
    null
  );
  const [xmpFile, setXmpFile] = useState<File | null>(null);
  const [editFormData, setEditFormData] = useState<EditFormData>({
    title: "",
    description: "",
    notes: "",
    tags: "",
    visible: true,
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleEdit = () => {
    setEditFormData({
      title: preset.title,
      description: preset.description || "",
      notes: preset.notes || "",
      tags: preset.tags.map((tag) => tag?.displayName || "Unknown").join(", "),
      visible: preset.isPublic !== false,
    });
    setParsedSettings(null);
    setSaveError(null);
    setSaveSuccess(false);
    setEditDialogOpen(true);
  };

  const handleDelete = () => {
    setDeleteDialogOpen(true);
  };

  const handleDeletePreset = async () => {
    try {
      await deletePreset({
        variables: { id: preset.id },
      });
      navigate("/");
    } catch (err) {
      console.error("Error deleting preset:", err);
    }
  };

  const handleToggleFeatured = async () => {
    try {
      await togglePresetFeatured(preset.id, preset.featured || false);
      window.location.reload();
    } catch (error) {
      console.error("Error toggling featured status:", error);
    }
  };

  const handleSettingsParsed = (settings: ParsedSettings, file?: File) => {
    if (!settings || typeof settings !== "object") {
      console.error("Invalid settings format received from XMP parser");
      return;
    }
    setParsedSettings(settings);
    if (file) setXmpFile(file);
  };

  const handleSavePreset = async () => {
    try {
      const updateInput: UpdatePresetInput = {
        title: editFormData.title,
        description: editFormData.description,
        notes: editFormData.notes,
        // Sent only when changed, so an ordinary edit never touches it.
        ...(editFormData.visible !== (preset.isPublic !== false)
          ? { isPublic: editFormData.visible }
          : {}),
      };

      if (parsedSettings) {
        updateInput.settings = {
          exposure: parsedSettings.exposure || 0,
          contrast: parsedSettings.contrast || 0,
          highlights: parsedSettings.highlights || 0,
          shadows: parsedSettings.shadows || 0,
          whites: parsedSettings.whites || 0,
          blacks: parsedSettings.blacks || 0,
          temp: parsedSettings.temp || 0,
          tint: parsedSettings.tint || 0,
          vibrance: parsedSettings.vibrance || 0,
          saturation: parsedSettings.saturation || 0,
          clarity: parsedSettings.clarity || 0,
          dehaze: parsedSettings.dehaze || 0,
          grain: parsedSettings.effects?.grainAmount
            ? {
                amount: parsedSettings.effects.grainAmount || 0,
                size: parsedSettings.effects.grainSize || 0,
                roughness: parsedSettings.effects.grainFrequency || 0,
              }
            : undefined,
          sharpening: parsedSettings.detail?.sharpness || 0,
          noiseReduction: parsedSettings.detail?.colorNoiseReduction
            ? {
                luminance: parsedSettings.detail.luminanceSmoothing || 0,
                detail: parsedSettings.detail.luminanceDetail || 0,
                color: parsedSettings.detail.colorNoiseReduction || 0,
              }
            : undefined,
        };

        if (parsedSettings.toneCurve) {
          updateInput.toneCurve = {
            rgb: parsedSettings.toneCurve.rgb || [],
            red: parsedSettings.toneCurve.red || [],
            green: parsedSettings.toneCurve.green || [],
            blue: parsedSettings.toneCurve.blue || [],
          };
        }

        // Store the new .xmp so settings stay re-derivable (best effort).
        if (xmpFile) {
          try {
            updateInput.xmpUrl = await uploadXmpToCloudinary(xmpFile);
          } catch (uploadError) {
            console.error("Error uploading XMP file:", uploadError);
          }
        }
      } else {
        updateInput.settings = stripTypename(preset.settings);
        if (preset.toneCurve) {
          updateInput.toneCurve = stripTypename(preset.toneCurve);
        }
      }

      const result = await updatePreset({
        variables: {
          id: preset.id,
          input: updateInput,
        },
        refetchQueries: [
          {
            query: GET_PRESET_BY_SLUG,
            variables: { slug: preset.slug },
          },
        ],
      });

      // errorPolicy "all" means GraphQL errors resolve instead of throwing —
      // without this check a failed save closed the dialog as a "success".
      if (result.errors?.length) {
        throw new ApolloError({ graphQLErrors: result.errors });
      }
      if (!result.data?.updatePreset) {
        throw new Error("Update returned no data");
      }

      setEditDialogOpen(false);
      setParsedSettings(null);
      setXmpFile(null);
      setSaveSuccess(true);
      setSaveError(null);
    } catch (err) {
      console.error("Error updating preset:", err);
      setSaveError(
        err instanceof Error
          ? `Failed to update preset: ${getErrorMessage(err)}`
          : "An error occurred while updating the preset. Please try again later."
      );
    }
  };

  return {
    deleteDialogOpen,
    setDeleteDialogOpen,
    editDialogOpen,
    setEditDialogOpen,
    parsedSettings,
    editFormData,
    setEditFormData,
    saveError,
    saveSuccess,
    deletingPreset,
    updatingPreset,
    handleEdit,
    handleDelete,
    handleDeletePreset,
    handleToggleFeatured,
    handleSettingsParsed,
    handleSavePreset,
  };
};
