const mongoose = require("mongoose");
const { UserInputError } = require("./errors");
const { POPULARITY_WEIGHTS } = require("./popularity");

/**
 * Shared like/unlike for Preset and FilmSim.
 *
 * Both used to be hand-rolled and both were broken: `likeFilmSim` was declared
 * in the schema with no resolver at all (it silently returned null), and
 * `likePreset` did a read-modify-write with no auth check, no null guard and no
 * way to undo (#128).
 *
 * The properties that matter here:
 *  - One atomic `findOneAndUpdate`. The precondition (`likes` does not already
 *    contain the user) is part of the query, so the counter cannot be
 *    incremented twice by two concurrent requests from the same user.
 *  - `likeCount` and `popularityScore` move with the array, in the same write.
 *    They are denormalised precisely so that a sort never has to load it.
 *  - Idempotent: liking twice is a no-op that still reports success, rather
 *    than an error the client has to special-case.
 *  - A malformed or unknown id is a UserInputError, not a CastError leaking
 *    out of Mongoose.
 */

const requireValidId = (id, label) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new UserInputError(`${label} is not a valid id`);
  }
  return id;
};

/**
 * @param {Function} [onAdded] called with the updated document only when this
 * call recorded a new like (not for a repeat), e.g. to notify the creator.
 * @returns {Promise<boolean>} true once the user's like is recorded (whether
 * this call added it or a previous one did).
 */
const addLike = async (model, id, user, label, onAdded) => {
  requireValidId(id, label);

  const updated = await model.findOneAndUpdate(
    { _id: id, likes: { $ne: user.id } },
    {
      $addToSet: { likes: user.id },
      $inc: { likeCount: 1, popularityScore: POPULARITY_WEIGHTS.like },
    },
    { new: true }
  );

  if (updated) {
    if (onAdded) await onAdded(updated);
    return true;
  }

  // Nothing matched: either the document is gone, or the user had already
  // liked it. Only the first is an error.
  if (!(await model.exists({ _id: id }))) {
    throw new UserInputError(`${label} not found`);
  }
  return true;
};

/**
 * @returns {Promise<boolean>} true once the user's like is gone (whether this
 * call removed it or it was never there).
 */
const removeLike = async (model, id, user, label) => {
  requireValidId(id, label);

  const updated = await model.findOneAndUpdate(
    { _id: id, likes: user.id },
    {
      $pull: { likes: user.id },
      $inc: { likeCount: -1, popularityScore: -POPULARITY_WEIGHTS.like },
    },
    { new: true }
  );

  if (updated) return true;

  if (!(await model.exists({ _id: id }))) {
    throw new UserInputError(`${label} not found`);
  }
  return true;
};

/**
 * The users behind a Preset's or FilmSim's `likes`, for the `likes: [User]`
 * field.
 *
 * `likes` is stored as user ids. Queries that don't populate it (getPreset,
 * for one) handed those raw ObjectIds to the User type, whose `id` then read
 * ObjectId#id, the 12-byte buffer, and the whole page failed with "ID cannot
 * represent value: Buffer" as soon as anything had a like. This accepts ids
 * or already-populated users and always returns User documents, in the
 * order they were liked. Deleted accounts are left out.
 */
const resolveLikers = async (parent) => {
  const ids = (parent.likes || []).map((like) =>
    String(like && like._id ? like._id : like)
  );
  if (ids.length === 0) return [];
  // Required here, not at the top: models/User pulls in more than this
  // module needs at load time.
  const User = require("../models/User");
  const users = await User.find(
    { _id: { $in: ids }, deletedAt: null },
    "username avatar"
  );
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
};

module.exports = { addLike, removeLike, requireValidId, resolveLikers };
