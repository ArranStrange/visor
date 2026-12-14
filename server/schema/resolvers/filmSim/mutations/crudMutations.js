const FilmSim = require("../../../../models/FilmSim");
const User = require("../../../../models/User");
const { createLogger } = require("../../../../utils/logger");
const {
  notifyAdminChange,
  removeNotificationsFor,
} = require("../../../../utils/notify");
const {
  requireAuth,
  requireOwnership,
} = require("../../../../utils/authHelpers");
const {
  createFilmSimTags,
  slugifyFilmSimName,
  attachFilmSimSampleImages,
} = require("../services/filmSimUpload");
const { buildFilmSimUpdate } = require("../services/updateInput");
const { publishedAtFor } = require("../../../../utils/draftVisibility");
const { setPreviewLink } = require("../../../../utils/previewLinks");

const logger = createLogger("resolvers:filmSim");

module.exports = {
  uploadFilmSim: async (
    _,
    {
      name,
      description,
      tags,
      settings,
      notes,
      sampleImages,
      compatibleSensors,
      isPublic,
    },
    { user }
  ) => {
    requireAuth(user, "You must be logged in to upload a film simulation");

    try {
      const tagIds = await createFilmSimTags(tags);

      const slug = slugifyFilmSimName(name);

      const filmSimData = {
        name,
        slug,
        description,
        compatibleSensors: compatibleSensors || [],
        type: "custom-recipe",
        isPublic: isPublic !== false,
        settings: {
          dynamicRange: settings.dynamicRange || 100,
          highlight: settings.highlight || 0,
          shadow: settings.shadow || 0,
          colour: settings.color || 0,
          sharpness: settings.sharpness || 0,
          noiseReduction: settings.noiseReduction || 0,
          grainEffect: settings.grainEffect || "OFF",
          clarity: settings.clarity || 0,
          whiteBalance: settings.whiteBalance || "auto",
          wbShift: settings.wbShift || { r: 0, b: 0 },
          filmSimulation: settings.filmSimulation || "",
          colorChromeEffect: settings.colorChromeEffect || "OFF",
          colorChromeFxBlue: settings.colorChromeFxBlue || "OFF",
        },
        notes,
        tags: tagIds,
        creator: user._id,
      };

      const filmSim = await FilmSim.create(filmSimData);
      // The profile lists uploads from this array; nothing added to it
      // before, so app uploads never showed on their creator's profile.
      await User.updateOne(
        { _id: user._id },
        { $addToSet: { uploadedFilmSims: filmSim._id } }
      );

      await attachFilmSimSampleImages(filmSim, sampleImages, user, {
        name,
        tags,
      });

      return filmSim;
    } catch (error) {
      logger.error("Error uploading film simulation", error);
      throw new Error("Failed to upload film simulation: " + error.message);
    }
  },

  createFilmSim: async (_, { input }, { user }) => {
    requireAuth(user, "Not authenticated");

    try {
      const { name, description, settings, tags, sampleImages } = input;

      const filmSim = await FilmSim.create({
        name,
        description,
        settings,
        creator: user._id,
        tags,
        sampleImages,
      });

      return filmSim;
    } catch (error) {
      logger.error("Create film simulation error", error);
      throw error;
    }
  },

  updateFilmSim: async (_, { id, input }, { user }) => {
    requireAuth(user, "Not authenticated");

    try {
      const filmSim = await FilmSim.findById(id);
      if (!filmSim) {
        throw new Error("Film simulation not found");
      }

      // Admins can edit or remove anyone's film sim, as with presets.
      requireOwnership(user, filmSim, "creator", { allowAdmin: true });

      const update = buildFilmSimUpdate(input);
      // Publishing a draft stamps publishedAt, so it arrives at the top of
      // Newest; see draftVisibility.publishedAtFor.
      if (update.isPublic === true) {
        update.publishedAt = publishedAtFor(filmSim, true);
        // A published recipe needs no preview link; retire it.
        update.previewToken = null;
      }

      const updatedFilmSim = await FilmSim.findByIdAndUpdate(
        id,
        { $set: update },
        { new: true }
      );

      await notifyAdminChange({
        actor: user,
        item: updatedFilmSim,
        kind: "FILMSIM",
        action: "edited",
      });
      return updatedFilmSim;
    } catch (error) {
      logger.error("Update film simulation error", error);
      throw error;
    }
  },

  setFilmSimPreviewLink: (_, { id, enabled }, { user }) =>
    setPreviewLink(FilmSim, id, enabled, user, "Film simulation"),

  deleteFilmSim: async (_, { id }, { user }) => {
    requireAuth(user, "Not authenticated");

    try {
      const filmSim = await FilmSim.findById(id);
      if (!filmSim) {
        throw new Error("Film simulation not found");
      }

      // Admins can edit or remove anyone's film sim, as with presets.
      requireOwnership(user, filmSim, "creator", { allowAdmin: true });

      await FilmSim.findByIdAndDelete(id);
      await User.updateOne(
        { _id: filmSim.creator },
        { $pull: { uploadedFilmSims: filmSim._id } }
      );
      await removeNotificationsFor({ itemId: filmSim._id });
      await notifyAdminChange({
        actor: user,
        item: filmSim,
        kind: "FILMSIM",
        action: "removed",
        removed: true,
      });
      return true;
    } catch (error) {
      logger.error("Delete film simulation error", error);
      throw error;
    }
  },
};
