const FilmSim = require("../../../../models/FilmSim");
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
const { initialIsPublic } = require("../services/visibility");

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
      draft,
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
        // No images means a draft: nothing goes public without a picture.
        isPublic: initialIsPublic({ draft, sampleImages }),
      };

      const filmSim = await FilmSim.create(filmSimData);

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

      const updatedFilmSim = await FilmSim.findByIdAndUpdate(
        id,
        { $set: buildFilmSimUpdate(input) },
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
