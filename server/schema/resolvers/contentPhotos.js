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
 * The creator and admins can manage photos on both types, matching who can
 * edit them (see updatePreset and updateFilmSim).
 */
const mongoose = require("mongoose");
const FilmSim = require("../../models/FilmSim");
const Preset = require("../../models/Preset");
const Image = require("../../models/Image");
const { requireAuth, requireOwnership } = require("../../utils/authHelpers");
const { notifyAdminChange } = require("../../utils/notify");
const { UserInputError } = require("../../utils/errors");
const { destroyImage, cloudinaryPublicId } = require("../../utils/cloudinaryAssets");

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
    allowAdmin: true,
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


// Members add their own photos to a preset ("Add Your Photo"). The browser
// uploads to Cloudinary unsigned, so the URL must at least be one of ours:
// nothing else may be stored and later rendered as a sample image.
const MAX_PRESET_SAMPLES = 50;
const MAX_CAPTION_LENGTH = 200;


module.exports = {
  Mutation: {
    addPhotoToPreset: async (_, { presetId, imageUrl, caption }, { user }) => {
      requireAuth(user, "You must be logged in to add a photo");
      requireIds(presetId);
      const publicId = cloudinaryPublicId(imageUrl);
      if (!publicId) throw new UserInputError("Photo must be uploaded to VISOR");
      const trimmedCaption = (caption || "").trim();
      if (trimmedCaption.length > MAX_CAPTION_LENGTH) {
        throw new UserInputError(`Captions can be up to ${MAX_CAPTION_LENGTH} characters`);
      }

      const preset = await Preset.findById(presetId).select("_id sampleImages");
      if (!preset) throw new UserInputError("Preset not found");
      if ((preset.sampleImages || []).length >= MAX_PRESET_SAMPLES) {
        throw new UserInputError("This preset already has the most photos it can hold");
      }

      const image = await Image.create({
        url: imageUrl,
        publicId,
        caption: trimmedCaption || undefined,
        uploader: user._id || user.id,
        associatedWith: { kind: "Preset", item: preset._id },
      });
      // Atomic cap check, so two uploads at once can't pass the limit.
      const { modifiedCount } = await Preset.updateOne(
        { _id: preset._id, [`sampleImages.${MAX_PRESET_SAMPLES - 1}`]: { $exists: false } },
        { $push: { sampleImages: image._id } }
      );
      if (!modifiedCount) {
        await Image.deleteOne({ _id: image._id });
        throw new UserInputError("This preset already has the most photos it can hold");
      }
      return image;
    },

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
      await notifyAdminChange({
        actor: user,
        item: filmSim,
        kind: "FILMSIM",
        action: "changed the main photo of",
      });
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
      await notifyAdminChange({
        actor: user,
        item: filmSim,
        kind: "FILMSIM",
        action: "removed a photo from",
      });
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
      await notifyAdminChange({
        actor: user,
        item: preset,
        kind: "PRESET",
        action: "changed the cover photo of",
      });
      return true;
    },

    clearPresetCoverPhoto: async (_, { presetId }, { user }) => {
      requireIds(presetId);
      const preset = await loadPresetForOwner(presetId, user);
      await Preset.updateOne({ _id: preset._id }, { $unset: { thumbnail: 1 } });
      await notifyAdminChange({
        actor: user,
        item: preset,
        kind: "PRESET",
        action: "reset the cover photo of",
      });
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
      await notifyAdminChange({
        actor: user,
        item: preset,
        kind: "PRESET",
        action: "removed a photo from",
      });
      return true;
    },
  },
};
