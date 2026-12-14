const Preset = require("../../../models/Preset");
const Discussion = require("../../../models/Discussion");
const User = require("../../../models/User");
const { publishedAtFor } = require("../../../utils/draftVisibility");
const { setPreviewLink } = require("../../../utils/previewLinks");
const { UserInputError } = require("../../../utils/errors");
const { createLogger } = require("../../../utils/logger");
const {
  requireAdmin,
  requireAuth,
  requireOwnership,
} = require("../../../utils/authHelpers");
const { addLike, removeLike, requireValidId } = require("../../../utils/likes");
const { POPULARITY_WEIGHTS } = require("../../../utils/popularity");
const {
  notifyAdminChange,
  notifyLike,
  removeNotificationsFor,
} = require("../../../utils/notify");
const {
  cleanSettings,
  cleanToneCurve,
  cleanComprehensiveSettings,
  formatToneCurvePoints,
} = require("./services/presetSettings");
const {
  createTagDocuments,
  generateUniqueSlug,
  attachPresetImages,
  createDiscussionForPreset,
} = require("./services/presetUpload");

const logger = createLogger("resolvers:preset");

module.exports = {
  createPreset: async (_, { input }, { user }) => {
    try {
      requireAuth(user, "Authentication required");
      if (!input.title) throw new Error("Title is required");
      if (!input.slug) throw new Error("Slug is required");
      if (!input.xmpUrl) throw new Error("XMP URL is required");
      const existingPreset = await Preset.findOne({ slug: input.slug });
      if (existingPreset)
        throw new Error("A preset with this slug already exists");
      const settings = input.settings || {};
      const presetData = {
        ...input,
        creator: user.id,
        settings: cleanSettings(settings),

        toneCurve: input.toneCurve
          ? {
              rgb: formatToneCurvePoints(input.toneCurve.rgb),
              red: formatToneCurvePoints(input.toneCurve.red),
              green: formatToneCurvePoints(input.toneCurve.green),
              blue: formatToneCurvePoints(input.toneCurve.blue),
            }
          : undefined,
      };
      const preset = await Preset.create(presetData);
      return preset;
    } catch (error) {
      logger.error("Error creating preset", error);
      throw error;
    }
  },

  updatePreset: async (_, { id, input }, { user }) => {
    requireAuth(user, "You must be logged in to update a preset");
    const preset = await Preset.findById(id);
    if (!preset) throw new Error("Preset not found");
    requireOwnership(user, preset, "creator", {
      // Admins can edit anyone's preset (and film sim; lists stay owner-only).
      allowAdmin: true,
      message: "Not authorized to update this preset",
    });
    const update = { ...input };
    const publishing = input.isPublic === true && preset.isPublic === false;
    if (input.isPublic === true) {
      update.publishedAt = publishedAtFor(preset, true);
      // A published recipe needs no preview link; retire it.
      update.previewToken = null;
    }
    const updated = await Preset.findByIdAndUpdate(id, update, { new: true });
    // A draft gets no discussion thread (it would be public); it gets one
    // the first time it's published.
    if (publishing && !(await Discussion.exists({ "linkedTo.refId": preset._id }))) {
      await createDiscussionForPreset({
        title: updated.title,
        tags: [],
        presetId: updated._id,
        user: { _id: updated.creator },
      });
    }
    await notifyAdminChange({ actor: user, item: updated, kind: "PRESET", action: "edited" });
    return updated;
  },

  setPresetPreviewLink: (_, { id, enabled }, { user }) =>
    setPreviewLink(Preset, id, enabled, user, "Preset"),

  deletePreset: async (_, { id }, { user }) => {
    requireAuth(user, "You must be logged in to delete a preset");
    const preset = await Preset.findById(id);
    if (!preset) return false;
    requireOwnership(user, preset, "creator", {
      allowAdmin: true,
      message: "Not authorized to delete this preset",
    });
    const deleted = await Preset.findByIdAndDelete(id);
    if (deleted) {
      await User.updateOne(
        { _id: deleted.creator },
        { $pull: { uploadedPresets: deleted._id } }
      );
      await removeNotificationsFor({ itemId: deleted._id });
      await notifyAdminChange({
        actor: user,
        item: deleted,
        kind: "PRESET",
        action: "removed",
        removed: true,
      });
    }
    return !!deleted;
  },

  likePreset: async (_, { presetId }, { user }) => {
    requireAuth(user, "You must be logged in to like a preset");
    return addLike(Preset, presetId, user, "Preset", (preset) =>
      notifyLike({ item: preset, kind: "PRESET", actor: user })
    );
  },

  unlikePreset: async (_, { presetId }, { user }) => {
    requireAuth(user, "You must be logged in to unlike a preset");
    return removeLike(Preset, presetId, user, "Preset");
  },

  downloadPreset: async (_, { presetId }, { user }) => {
    // Was a read-modify-write with no auth check and no null guard, so a bad
    // id threw a TypeError on `preset.downloads` and two concurrent downloads
    // could both read the same count and write the same increment.
    requireAuth(user, "You must be logged in to download a preset");
    requireValidId(presetId, "Preset");

    const updated = await Preset.findByIdAndUpdate(
      presetId,
      {
        $inc: {
          downloads: 1,
          popularityScore: POPULARITY_WEIGHTS.download,
        },
      },
      { new: true }
    );

    if (!updated) throw new UserInputError("Preset not found");
    return true;
  },

  uploadPreset: async (
    _,
    {
      title,
      description,
      settings,
      toneCurve,
      notes,
      tags,
      beforeImage,
      afterImage,
      sampleImages,
      xmpUrl,

      cameraProfileDigest,
      profileName,
      lookTableName,
      version,
      processVersion,
      cameraProfile,
      whiteBalance,
      colorGrading: colorGradingParam,
      lensCorrections,
      optics,
      transform,
      effects,
      calibration,
      crop,
      orientation,
      metadata,
      hasSettings,
      rawFileName,
      snapshot,
      isPublic,
    },
    { user }
  ) => {
    if (!user) {
      logger.error("No user found in context");
    }
    requireAuth(user, "You must be logged in to upload a preset");

    try {
      const tagDocuments = await createTagDocuments(tags);

      const slug = await generateUniqueSlug(Preset, title);

      const colorGradingFromSettings =
        settings && settings.colorGrading ? settings.colorGrading : null;
      const finalColorGrading = colorGradingFromSettings || colorGradingParam;

      const comprehensiveSettings = cleanComprehensiveSettings({
        cameraProfileDigest,
        profileName,
        lookTableName,
        version,
        processVersion,
        cameraProfile,
        whiteBalance,
        colorGrading: finalColorGrading,
        lensCorrections,
        optics,
        transform,
        effects,
        calibration,
        crop,
        orientation,
        metadata,
        hasSettings,
        rawFileName,
        snapshot,
      });

      const preset = new Preset({
        title,
        description,
        xmpUrl,
        settings: cleanSettings(settings),
        toneCurve: cleanToneCurve(toneCurve),
        notes,
        tags: tagDocuments,
        creator: user._id,
        slug,
        isPublic: isPublic !== false,
        ...comprehensiveSettings,
      });

      await preset.save();
      // The profile lists uploads from this array; nothing added to it
      // before, so app uploads never showed on their creator's profile.
      await User.updateOne(
        { _id: user._id },
        { $addToSet: { uploadedPresets: preset._id } }
      );

      await attachPresetImages(
        preset,
        { beforeImage, afterImage, sampleImages },
        user
      );

      await preset.save();

      const finalPreset = await Preset.findById(preset._id)
        .populate("creator")
        .populate("tags")
        .populate("beforeImage")
        .populate("afterImage")
        .populate("sampleImages");

      if (!finalPreset) {
        throw new Error("Preset not found after save");
      }

      // A draft's thread waits until it's published (see updatePreset).
      if (isPublic !== false) {
        await createDiscussionForPreset({
          title,
          tags,
          presetId: preset._id,
          user,
        });
      }

      return finalPreset;
    } catch (error) {
      logger.error("Error in uploadPreset resolver", error);
      throw new Error(`Failed to upload preset: ${error.message}`);
    }
  },

  makePresetFeatured: async (_, { presetId }, { user }) => {
    requireAdmin(user, "Only administrators can feature presets");

    try {
      // First, unfeature all other presets
      await Preset.updateMany(
        { _id: { $ne: presetId } },
        { $set: { featured: false } }
      );

      const preset = await Preset.findById(presetId);
      if (!preset) {
        throw new UserInputError("Preset not found");
      }

      preset.featured = true;
      await preset.save();

      return preset;
    } catch (error) {
      logger.error("Make preset featured error", error);
      throw new Error("Failed to feature preset");
    }
  },

  removePresetFeatured: async (_, { presetId }, { user }) => {
    requireAdmin(user, "Only administrators can remove featured status");

    try {
      const preset = await Preset.findById(presetId);
      if (!preset) {
        throw new UserInputError("Preset not found");
      }

      preset.featured = false;
      await preset.save();

      return preset;
    } catch (error) {
      logger.error("Remove preset featured error", error);
      throw new Error("Failed to remove featured status");
    }
  },
};
