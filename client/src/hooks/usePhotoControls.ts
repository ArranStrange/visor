import { useMutation } from "@apollo/client";
import {
  CLEAR_PRESET_COVER_PHOTO,
  DELETE_FILMSIM_PHOTO,
  DELETE_PRESET_PHOTO,
  SET_FILMSIM_MAIN_PHOTO,
  SET_PRESET_COVER_PHOTO,
} from "../graphql/contentPhotos";

type Refetch = () => Promise<unknown>;

/*
 * Each action resolves once the detail query has refetched. The refetch
 * rewrites the normalised FilmSim/Preset entry, so cards elsewhere in the
 * cache pick up the new main photo or cover without their own refetch.
 * Errors are left to the caller, which shows them beside the photos.
 */

export const useFilmSimPhotoControls = (
  filmSimId: string | undefined,
  refetch: Refetch
) => {
  const [setMain] = useMutation(SET_FILMSIM_MAIN_PHOTO);
  const [deletePhoto] = useMutation(DELETE_FILMSIM_PHOTO);

  return {
    setMainPhoto: async (imageId: string) => {
      await setMain({ variables: { filmSimId, imageId } });
      await refetch();
    },
    deletePhoto: async (imageId: string) => {
      await deletePhoto({ variables: { filmSimId, imageId } });
      await refetch();
    },
  };
};

export const usePresetPhotoControls = (
  presetId: string | undefined,
  refetch: Refetch
) => {
  const [setCover] = useMutation(SET_PRESET_COVER_PHOTO);
  const [clearCover] = useMutation(CLEAR_PRESET_COVER_PHOTO);
  const [deletePhoto] = useMutation(DELETE_PRESET_PHOTO);

  return {
    setCoverPhoto: async (imageId: string) => {
      await setCover({ variables: { presetId, imageId } });
      await refetch();
    },
    resetCoverPhoto: async () => {
      await clearCover({ variables: { presetId } });
      await refetch();
    },
    deletePhoto: async (imageId: string) => {
      await deletePhoto({ variables: { presetId, imageId } });
      await refetch();
    },
  };
};
