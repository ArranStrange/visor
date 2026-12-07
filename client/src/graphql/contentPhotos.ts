import { gql } from "@apollo/client";

/** Owner only. The main photo is the film sim's first sample image. */
export const SET_FILMSIM_MAIN_PHOTO = gql`
  mutation SetFilmSimMainPhoto($filmSimId: ID!, $imageId: ID!) {
    setFilmSimMainPhoto(filmSimId: $filmSimId, imageId: $imageId)
  }
`;

/** Owner only. The server keeps the last photo. */
export const DELETE_FILMSIM_PHOTO = gql`
  mutation DeleteFilmSimPhoto($filmSimId: ID!, $imageId: ID!) {
    deleteFilmSimPhoto(filmSimId: $filmSimId, imageId: $imageId)
  }
`;

/** Owner or admin. Any of the preset's photos can be the cover. */
export const SET_PRESET_COVER_PHOTO = gql`
  mutation SetPresetCoverPhoto($presetId: ID!, $imageId: ID!) {
    setPresetCoverPhoto(presetId: $presetId, imageId: $imageId)
  }
`;

/** Owner or admin. Puts the cover back on the after image. */
export const CLEAR_PRESET_COVER_PHOTO = gql`
  mutation ClearPresetCoverPhoto($presetId: ID!) {
    clearPresetCoverPhoto(presetId: $presetId)
  }
`;

/** Owner or admin. Sample photos only; the before/after pair stays. */
export const DELETE_PRESET_PHOTO = gql`
  mutation DeletePresetPhoto($presetId: ID!, $imageId: ID!) {
    deletePresetPhoto(presetId: $presetId, imageId: $imageId)
  }
`;
