import React, { useState } from "react";
import { Container, Typography, Alert, Box } from "@mui/material";
import { ApolloError, useApolloClient, useMutation } from "@apollo/client";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  GET_MY_LOADOUTS,
  SET_LOADOUT_SLOTS,
} from "@/features/loadouts/graphql/loadouts";
import type { Loadout } from "@/features/loadouts/types/loadouts";
import { slotsWith } from "@/features/loadouts/utils/slotInput";
import { useAuth } from "../../context/AuthContext";

import { useImageUpload } from "@/features/film-sims/hooks/useImageUpload";

import UploadFilmSimForm from "./UploadFilmSimForm";
import { buildFilmSimVariables } from "./buildFilmSimVariables";

import {
  FilmSimFormState,
  FilmSimSettings,
} from "@/features/film-sims/types/filmSim";
import {
  FilmSimFormField,
  FilmSimFormValue,
} from "@/features/film-sims/hooks/useFilmSimForm";
import { DEFAULT_FILM_SIM_SETTINGS } from "@/features/film-sims/utils/filmSimConfig";
import {
  UPLOAD_FILM_SIM,
  type UploadFilmSimMutationData,
  type UploadFilmSimMutationVariables,
} from "@/features/film-sims/graphql/filmSims";
import { useDocumentMeta } from "../../hooks/useDocumentMeta";

const UploadFilmSim: React.FC = () => {
  useDocumentMeta({ title: "Upload a film sim" });
  const { user } = useAuth();
  const navigate = useNavigate();
  const [uploadFilmSim] = useMutation<
    UploadFilmSimMutationData,
    UploadFilmSimMutationVariables
  >(UPLOAD_FILM_SIM);
  const client = useApolloClient();
  const [setLoadoutSlots] = useMutation(SET_LOADOUT_SLOTS);

  // ?loadout=…&slot=…: made from an empty bank in the wallet, so the new
  // recipe goes straight into that bank.
  const [searchParams] = useSearchParams();
  const forLoadout = searchParams.get("loadout");
  const slotParam = Number(searchParams.get("slot"));
  const forSlot =
    forLoadout && Number.isInteger(slotParam) && slotParam >= 0
      ? slotParam
      : null;

  const [formState, setFormState] = useState<FilmSimFormState>({
    title: "",
    description: "",
    tags: [],
    tagInput: "",
    compatibleSensors: [],
    sampleImages: [],
    uploadedImageUrls: [],
    notes: "",
    settings: DEFAULT_FILM_SIM_SETTINGS as FilmSimSettings,
  });

  const { isUploading, fileError, setFileError, uploadImages } = useImageUpload(
    {
      uploadPreset: "FilmSimSamples",
      folder: "filmsims",
    }
  );

  const [errors, setErrors] = useState<string[]>([]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ py: { xs: 2, md: 3 } }}>
        <Typography variant="h4" gutterBottom>
          Upload Film Simulation
        </Typography>

        {forSlot !== null && (
          <Alert severity="info" sx={{ mb: 2 }}>
            This recipe goes into C{forSlot + 1} of your loadout. Save it as a
            draft if you haven't got a photo yet.
          </Alert>
        )}

        {!user && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            You must be logged in to upload a film simulation. Please log in to
            continue.
          </Alert>
        )}

        <UploadFilmSimForm
          formState={formState}
          isLoggedIn={!!user}
          isUploading={isUploading}
          fileError={fileError}
          errors={errors}
          onSubmit={handleSubmit}
          onSaveDraft={() => save(true)}
          onTitleChange={handleTitleChange}
          onDescriptionChange={handleDescriptionChange}
          onSettingChange={handleSettingChange}
          onTagInputChange={handleTagInputChange}
          onTagKeyDown={handleTagKeyDown}
          onRemoveTag={handleRemoveTag}
          onCompatibleSensorsChange={handleCompatibleSensorsChange}
          onImageUpload={handleImageUpload}
          onRemoveImage={handleRemoveImage}
          onNotesChange={handleNotesChange}
          onClearErrors={handleClearErrors}
        />
      </Box>
    </Container>
  );

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFormState((prev) => ({ ...prev, title: e.target.value }));
  }

  function handleDescriptionChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setFormState((prev) => ({ ...prev, description: e.target.value }));
  }

  function handleSettingChange(
    settingKey: FilmSimFormField,
    value: FilmSimFormValue
  ) {
    if (settingKey.startsWith("settings.")) {
      const actualKey = settingKey.replace("settings.", "");
      setFormState((prev) => ({
        ...prev,
        settings: { ...prev.settings, [actualKey]: value },
      }));
    } else {
      setFormState((prev) => ({
        ...prev,
        settings: { ...prev.settings, [settingKey]: value },
      }));
    }
  }

  function handleTagInputChange(value: string) {
    setFormState((prev) => ({ ...prev, tagInput: value }));
  }

  function handleTagKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && formState.tagInput.trim()) {
      e.preventDefault();
      const newTag = formState.tagInput.trim().toLowerCase();
      if (!formState.tags.includes(newTag)) {
        setFormState((prev) => ({
          ...prev,
          tags: [...prev.tags, newTag],
          tagInput: "",
        }));
      }
    }
  }

  function handleRemoveTag(tag: string) {
    setFormState((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  }

  function handleCompatibleSensorsChange(value: string[]) {
    setFormState((prev) => ({ ...prev, compatibleSensors: value }));
  }

  function handleNotesChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setFormState((prev) => ({ ...prev, notes: e.target.value }));
  }

  function handleClearErrors() {
    setErrors([]);
    setFileError(null);
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    uploadImages(files, (uploadedFiles, urls) => {
      setFormState((prev) => ({
        ...prev,
        sampleImages: [...prev.sampleImages, ...uploadedFiles],
        uploadedImageUrls: [...prev.uploadedImageUrls, ...urls],
      }));
    });
    e.target.value = "";
  }

  function handleRemoveImage(index: number) {
    setFormState((prev) => ({
      ...prev,
      sampleImages: prev.sampleImages.filter((_, i) => i !== index),
      uploadedImageUrls: prev.uploadedImageUrls.filter((_, i) => i !== index),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    return save(false);
  }

  /**
   * Publishes, or saves a draft only you can see. A draft needs just a
   * name: the photo and tags can come later, before it's published.
   */
  /** Puts the new recipe in the bank it was made for. False if it couldn't. */
  async function fillBank(filmSimId: string): Promise<boolean> {
    if (!forLoadout || forSlot === null) return false;
    try {
      const { data } = await client.query<{ getMyLoadouts: Loadout[] }>({
        query: GET_MY_LOADOUTS,
        fetchPolicy: "network-only",
      });
      const loadout = data.getMyLoadouts.find((l) => l.id === forLoadout);
      if (!loadout) return false;
      await setLoadoutSlots({
        variables: {
          id: loadout.id,
          slots: slotsWith(loadout.slots, forSlot, filmSimId),
        },
      });
      return true;
    } catch (err) {
      // The recipe is saved either way; it just opens on its own page.
      console.error("Couldn't add the recipe to the loadout:", err);
      return false;
    }
  }

  async function save(asDraft: boolean) {
    setErrors([]);
    setFileError(null);

    if (!user) return;

    const validationErrors: string[] = [];
    if (!formState.title.trim()) validationErrors.push("Name is required");
    if (!asDraft && !formState.tags.length)
      validationErrors.push("Please add at least one tag");
    if (!asDraft && !formState.uploadedImageUrls.length)
      validationErrors.push("Please add at least one sample image");

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const variables = {
        ...buildFilmSimVariables(formState),
        ...(asDraft ? { isPublic: false } : {}),
      };
      const result = await uploadFilmSim({ variables });

      if (result.errors) {
        throw new ApolloError({ graphQLErrors: result.errors });
      }
      if (!result.data?.uploadFilmSim) {
        throw new Error("Failed to upload film simulation");
      }

      const created = result.data.uploadFilmSim;
      if (forLoadout && forSlot !== null && (await fillBank(created.id))) {
        navigate(`/wallet?loadout=${encodeURIComponent(forLoadout)}`);
        return;
      }
      navigate(`/filmsim/${created.slug}`);
    } catch (err) {
      console.error("Error uploading:", err);
      setErrors(["Failed to upload film simulation. Please try again."]);
    }
  }
};

export default UploadFilmSim;
