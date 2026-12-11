const { AuthenticationError, UserInputError } = require("../../../../utils/errors");

// Film sim drafts.
//
// A film sim is either a draft (isPublic: false, seen only by its creator and
// admins) or published (isPublic: true, seen by everyone). Drafts exist so a
// user can pack a recipe into their wallet before they have photos for it;
// the one hard rule is that nothing goes public without at least one sample
// image.
//
// `isPublic` predates drafts and defaults to true, so documents written
// before this change are treated as published. Public queries therefore
// match `isPublic: { $ne: false }` rather than `isPublic: true`, which also
// covers any document missing the field.

/** Mongo clause for "anyone may see this film sim". */
const PUBLIC_FILM_SIM_CLAUSE = Object.freeze({ isPublic: { $ne: false } });

const idOf = (value) => {
  if (value == null) return "";
  return (value._id || value.id || value).toString();
};

const isAdmin = (user) => !!(user && user.isAdmin);

const isCreator = (user, filmSim) =>
  !!user && !!filmSim && idOf(filmSim.creator) !== "" &&
  idOf(filmSim.creator) === idOf(user);

const isDraft = (filmSim) => !!filmSim && filmSim.isPublic === false;

const hasSampleImages = (filmSim) =>
  Array.isArray(filmSim && filmSim.sampleImages) &&
  filmSim.sampleImages.length > 0;

/** Who may open a film sim: everyone if published, creator/admin if a draft. */
const canViewFilmSim = (user, filmSim) =>
  !!filmSim && (!isDraft(filmSim) || isCreator(user, filmSim) || isAdmin(user));

/**
 * Mongo clause for "this caller may see this film sim": public ones, plus the
 * caller's own drafts. Admins see everything.
 */
const visibleFilmSimClause = (user) => {
  if (isAdmin(user)) return {};
  if (!user) return { ...PUBLIC_FILM_SIM_CLAUSE };
  return { $or: [{ ...PUBLIC_FILM_SIM_CLAUSE }, { creator: user._id }] };
};

/**
 * isPublic for a new upload. An upload with no images is always a draft;
 * one with images is public unless the uploader asked for a draft.
 */
const initialIsPublic = ({ draft, sampleImages }) =>
  !draft && Array.isArray(sampleImages) && sampleImages.length > 0;

/**
 * Gate publish/unpublish. The creator or an admin may move a film sim either
 * way; publishing still needs a sample image, admin or not.
 */
const assertCanSetPublished = (user, filmSim, publish) => {
  if (!isCreator(user, filmSim) && !isAdmin(user)) {
    throw new AuthenticationError(
      `You don't have permission to ${publish ? "publish" : "unpublish"} this film sim`
    );
  }
  if (publish && !hasSampleImages(filmSim)) {
    throw new UserInputError(
      "Add at least one sample image before publishing this film sim"
    );
  }
};

module.exports = {
  PUBLIC_FILM_SIM_CLAUSE,
  isDraft,
  hasSampleImages,
  canViewFilmSim,
  visibleFilmSimClause,
  initialIsPublic,
  assertCanSetPublished,
};
