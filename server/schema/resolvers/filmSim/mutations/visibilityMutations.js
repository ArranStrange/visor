const { isValidObjectId } = require("mongoose");
const FilmSim = require("../../../../models/FilmSim");
const { requireAuth } = require("../../../../utils/authHelpers");
const { UserInputError } = require("../../../../utils/errors");
const { createLogger } = require("../../../../utils/logger");
const { notifyAdminChange } = require("../../../../utils/notify");
const { populateFilmSim } = require("../services/populateFilmSim");
const { ensureFilmSimDiscussion } = require("../services/filmSimUpload");
const {
  assertCanSetPublished,
  canViewFilmSim,
} = require("../services/visibility");

const logger = createLogger("resolvers:filmSim:visibility");

// Move a film sim between draft and published. The creator or an admin may
// do either; publishing needs at least one sample image (see visibility.js).
const setPublished = async (id, user, publish) => {
  requireAuth(user, `You must be logged in to ${publish ? "publish" : "unpublish"} a film sim`);

  const filmSim = isValidObjectId(id) ? await FilmSim.findById(id) : null;
  // Not found and "someone else's draft" look the same to a stranger.
  if (!filmSim || !canViewFilmSim(user, filmSim)) {
    throw new UserInputError("Film simulation not found");
  }

  assertCanSetPublished(user, filmSim, publish);

  if (filmSim.isPublic !== publish) {
    filmSim.isPublic = publish;
    await filmSim.save();

    if (publish) {
      await ensureFilmSimDiscussion(filmSim, user);
    }

    // Same audit trail as an admin edit of someone else's film sim.
    try {
      await notifyAdminChange({
        actor: user,
        item: filmSim,
        kind: "FILMSIM",
        action: publish ? "published" : "unpublished",
      });
    } catch (error) {
      logger.error("Error notifying film sim visibility change", error);
    }
  }

  return populateFilmSim(FilmSim.findById(filmSim._id));
};

module.exports = {
  publishFilmSim: (_, { id }, { user }) => setPublished(id, user, true),
  unpublishFilmSim: (_, { id }, { user }) => setPublished(id, user, false),
};
