const FilmSim = require("../../../../models/FilmSim");
const Preset = require("../../../../models/Preset");
const { UserInputError } = require("../../../../utils/errors");
const { createLogger } = require("../../../../utils/logger");
const {
  requireAdmin,
  requireAuth,
  requireOwnership,
} = require("../../../../utils/authHelpers");
const { populateFilmSim } = require("../services/populateFilmSim");

const logger = createLogger("resolvers:filmSim");

module.exports = {
  addRecommendedPreset: async (_, { filmSimId, presetId }, { user }) => {
    requireAuth(user, "Not authenticated");

    try {
      const filmSim = await FilmSim.findById(filmSimId);
      if (!filmSim) {
        throw new Error("Film simulation not found");
      }

      requireOwnership(user, filmSim, "creator", {
        allowAdmin: false,
        message: "Not authorized to modify this film simulation",
      });

      const preset = await Preset.findById(presetId);
      if (!preset) {
        throw new Error("Preset not found");
      }

      if (filmSim.recommendedPresets.includes(presetId)) {
        throw new Error("Preset is already in recommended presets");
      }

      filmSim.recommendedPresets.push(presetId);
      await filmSim.save();

      return await populateFilmSim(FilmSim.findById(filmSimId));
    } catch (error) {
      logger.error("Add recommended preset error", error);
      throw error;
    }
  },

  removeRecommendedPreset: async (_, { filmSimId, presetId }, { user }) => {
    requireAuth(user, "Not authenticated");

    try {
      const filmSim = await FilmSim.findById(filmSimId);
      if (!filmSim) {
        throw new Error("Film simulation not found");
      }

      requireOwnership(user, filmSim, "creator", {
        allowAdmin: false,
        message: "Not authorized to modify this film simulation",
      });

      const presetIndex = filmSim.recommendedPresets.indexOf(presetId);
      if (presetIndex === -1) {
        throw new Error("Preset is not in recommended presets");
      }

      filmSim.recommendedPresets.splice(presetIndex, 1);
      await filmSim.save();

      return await populateFilmSim(FilmSim.findById(filmSimId));
    } catch (error) {
      logger.error("Remove recommended preset error", error);
      throw error;
    }
  },

  makeFilmSimFeatured: async (_, { filmSimId }, { user }) => {
    requireAdmin(user, "Only administrators can feature film sims");

    try {
      // First, unfeature all other film sims
      await FilmSim.updateMany(
        { _id: { $ne: filmSimId } },
        { $set: { featured: false } }
      );

      // Set only this field: a full save() re-validates the whole document,
      // and older film sims carry stray values (e.g. `likes: [0]`) that
      // fail validation and blocked featuring.
      const filmSim = await FilmSim.findByIdAndUpdate(
        filmSimId,
        { $set: { featured: true } },
        { new: true }
      );
      if (!filmSim) {
        throw new UserInputError("Film sim not found");
      }

      return filmSim;
    } catch (error) {
      logger.error("Make film sim featured error", error);
      throw new Error("Failed to feature film sim");
    }
  },

  removeFilmSimFeatured: async (_, { filmSimId }, { user }) => {
    requireAdmin(user, "Only administrators can remove featured status");

    try {
      const filmSim = await FilmSim.findByIdAndUpdate(
        filmSimId,
        { $set: { featured: false } },
        { new: true }
      );
      if (!filmSim) {
        throw new UserInputError("Film sim not found");
      }

      return filmSim;
    } catch (error) {
      logger.error("Remove film sim featured error", error);
      throw new Error("Failed to remove featured status");
    }
  },
};
