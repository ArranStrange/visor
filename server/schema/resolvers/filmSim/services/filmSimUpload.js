const Tag = require("../../../../models/Tag");
const Image = require("../../../../models/Image");
const Discussion = require("../../../../models/Discussion");
const { createLogger } = require("../../../../utils/logger");

const logger = createLogger("resolvers:filmSim:upload");

const createFilmSimTags = async (tagNames) => {
  return Promise.all(
    (tagNames || []).map(async (tagName) => {
      const existingTag = await Tag.findOneAndUpdate(
        { name: tagName.toLowerCase() },
        {
          $set: { displayName: tagName },
          // "film" is the Tag model's value for film sims. Set only when the
          // tag is new: a tag presets already use keeps its category.
          $setOnInsert: { category: "film" },
        },
        { new: true, upsert: true }
      );
      return existingTag._id;
    })
  );
};

const slugifyFilmSimName = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const attachFilmSimSampleImages = async (
  filmSim,
  sampleImages,
  user,
  { name, tags } = {}
) => {
  if (!sampleImages || sampleImages.length === 0) return;

  const images = await Promise.all(
    sampleImages.map(async (image) => {
      const imageDoc = await Image.create({
        url: image.url,
        publicId: image.publicId,
        uploader: user._id,
        associatedWith: {
          kind: "FilmSim",
          item: filmSim._id,
        },
      });
      return imageDoc._id;
    })
  );

  filmSim.sampleImages = images.map((img) => img._id);
  await filmSim.save();

  // A draft gets its discussion thread when it's published, not before:
  // the Discussions page is public.
  if (filmSim.isPublic !== false) {
    await ensureFilmSimDiscussion(filmSim, user, { name, tags });
  }
};

/**
 * Open the film sim's discussion thread if it doesn't have one yet. Called on
 * upload of a public film sim and again on publish, so a draft that's
 * published later still gets its thread, exactly once.
 */
const ensureFilmSimDiscussion = async (filmSim, user, { name, tags } = {}) => {
  try {
    const exists = await Discussion.exists({
      "linkedTo.type": "filmsim",
      "linkedTo.refId": filmSim._id,
    });
    if (exists) return;

    await Discussion.create({
      title: name || filmSim.name,
      linkedTo: {
        type: "filmsim",
        refId: filmSim._id,
      },
      tags: tags || [],
      createdBy: filmSim.creator || user._id,
      followers: [filmSim.creator || user._id], // Auto-subscribe creator
    });
  } catch (discussionError) {
    logger.error("Error creating discussion for film sim", discussionError);
  }
};

module.exports = {
  createFilmSimTags,
  slugifyFilmSimName,
  attachFilmSimSampleImages,
  ensureFilmSimDiscussion,
};
