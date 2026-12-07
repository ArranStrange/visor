/**
 * Owner controls for the photos on a film sim or preset: choose the main
 * (cover) photo and delete photos.
 *
 * Film sims: the main photo is sampleImages[0]. Every card, list and share
 * preview already reads the first sample image, so "set as main" moves the
 * photo to the front rather than adding a field. A film sim always keeps at
 * least one photo (upload requires one).
 *
 * Presets: the cover is stored as `thumbnail` (the image URL). Cards fall
 * back to afterImage when it is unset. Any of the preset's photos can be the
 * cover, but only sample photos can be deleted: the before/after pair drives
 * the comparison slider.
 *
 * Permissions follow each type's existing rules: film sims are owner-only,
 * presets also allow admins (see updatePreset / deletePreset).
 */
const mongoose = require("mongoose");
const FilmSim = require("../../models/FilmSim");
const Preset = require("../../models/Preset");
const Image = require("../../models/Image");
const { requireAuth, requireOwnership } = require("../../utils/authHelpers");
const { UserInputError } = require("../../utils/errors");
const { destroyImage } = require("../../utils/cloudinaryAssets");

const sameId = (a, b) => a != null && b != null && a.toString() === b.toString();

const requireIds = (...ids) => {
  if (!ids.every((id) => mongoose.isValidObjectId(id))) {
    throw new UserInputError("Invalid id");
  }
};

const loadFilmSimForOwner = async (filmSimId, user) => {
  requireAuth(user, "You must be logged in to manage photos");
  const filmSim = await FilmSim.findById(filmSimId);
  if (!filmSim) throw new UserInputError("Film simulation not found");
  requireOwnership(user, filmSim, "creator", {
    allowAdmin: false,
    message: "Only the creator can manage this film simulation's photos",
  });
  return filmSim;
};

const loadPresetForOwner = async (presetId, user) => {
  requireAuth(user, "You must be logged in to manage photos");
  const preset = await Preset.findById(presetId);
  if (!preset) throw new UserInputError("Preset not found");
  requireOwnership(user, preset, "creator", {
    allowAdmin: true,
    message: "Only the creator can manage this preset's photos",
  });
  return preset;
};

// Remove the Image document, then its Cloudinary file. The file is
// best-effort (see utils/cloudinaryAssets): the photo is already gone from
// VISOR either way.
const removeImage = async (image) => {
  await Image.deleteOne({ _id: image._id });
  await destroyImage(image.publicId);
};

module.exports = {
  Mutation: {
    setFilmSimMainPhoto: async (_, { filmSimId, imageId }, { user }) => {
      requireIds(filmSimId, imageId);
      const filmSim = await loadFilmSimForOwner(filmSimId, user);

      const ids = filmSim.sampleImages.map(String);
      if (!ids.includes(String(imageId))) {
        throw new UserInputError("That photo is not on this film simulation");
      }

      const reordered = [
        imageId,
        ...ids.filter((id) => id !== String(imageId)),
      ];
      await FilmSim.updateOne(
        { _id: filmSim._id },
        { $set: { sampleImages: reordered } }
      );
      return true;
    },

    deleteFilmSimPhoto: async (_, { filmSimId, imageId }, { user }) => {
      requireIds(filmSimId, imageId);
      const filmSim = await loadFilmSimForOwner(filmSimId, user);

      if (!filmSim.sampleImages.some((id) => sameId(id, imageId))) {
        throw new UserInputError("That photo is not on this film simulation");
      }

      // The filter keeps the last photo even if two deletes race: the
      // update only matches while a second photo still exists.
      const result = await FilmSim.updateOne(
        { _id: filmSim._id, sampleImages: imageId, "sampleImages.1": { $exists: true } },
        { $pull: { sampleImages: imageId } }
      );
      if (result.modifiedCount === 0) {
        throw new UserInputError(
          "A film simulation needs at least one photo. Add another before deleting this one."
        );
      }

      const image = await Image.findById(imageId);
      if (image) await removeImage(image);
      return true;
    },

    setPresetCoverPhoto: async (_, { presetId, imageId }, { user }) => {
      requireIds(presetId, imageId);
      const preset = await loadPresetForOwner(presetId, user);

      const ownImageIds = [
        preset.beforeImage,
        preset.afterImage,
        ...(preset.sampleImages || []),
      ];
      if (!ownImageIds.some((id) => sameId(id, imageId))) {
        throw new UserInputError("That photo is not on this preset");
      }

      const image = await Image.findById(imageId);
      if (!image) throw new UserInputError("Photo not found");

      await Preset.updateOne(
        { _id: preset._id },
        { $set: { thumbnail: image.url } }
      );
      return true;
    },

    clearPresetCoverPhoto: async (_, { presetId }, { user }) => {
      requireIds(presetId);
      const preset = await loadPresetForOwner(presetId, user);
      await Preset.updateOne({ _id: preset._id }, { $unset: { thumbnail: 1 } });
      return true;
    },

    deletePresetPhoto: async (_, { presetId, imageId }, { user }) => {
      requireIds(presetId, imageId);
      const preset = await loadPresetForOwner(presetId, user);

      if (sameId(preset.beforeImage, imageId) || sameId(preset.afterImage, imageId)) {
        throw new UserInputError(
          "The before and after photos can't be deleted; they make up the comparison"
        );
      }
      if (!(preset.sampleImages || []).some((id) => sameId(id, imageId))) {
        throw new UserInputError("That photo is not on this preset");
      }

      const image = await Image.findById(imageId);
      const update = { $pull: { sampleImages: imageId } };
      // Deleting the cover photo puts the card back on the after image.
      if (image && preset.thumbnail === image.url) {
        update.$unset = { thumbnail: 1 };
      }
      await Preset.updateOne({ _id: preset._id }, update);

      if (image) await removeImage(image);
      return true;
    },
  },
};
