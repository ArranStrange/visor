const FilmSim = require("../../../models/FilmSim");
const Preset = require("../../../models/Preset");
const UserList = require("../../../models/UserList");
const { createLogger } = require("../../../utils/logger");
const {
  adjustSaveCounts,
  isMember,
  membersToAdd,
} = require("../../../utils/saveCounts");
const {
  requireAdmin,
  requireAuth,
  requireOwnership,
} = require("../../../utils/authHelpers");
const { serializeUserListDetail } = require("./services/listSerializers");
const { notifySaves } = require("../../../utils/notify");
const { UserInputError } = require("../../../utils/errors");
const { visibleFilmSimClause } = require("../filmSim/services/visibility");

const logger = createLogger("resolvers:list");

module.exports = {
  createUserList: async (_, { input }, { user }) => {
    requireAuth(user, "You must be logged in to create a list");

    try {
      const list = await UserList.create({
        name: input.name,
        description: input.description,
        isPublic: input.isPublic || false,
        owner: user._id,
        presets: [],
        filmSims: [],
      });

      const listObj = list.toObject();
      return {
        ...listObj,
        id: listObj._id.toString(),
        owner: {
          id: user._id.toString(),
          username: user.username,
          avatar: user.avatar,
        },
        presets: [],
        filmSims: [],
      };
    } catch (error) {
      logger.error("Error creating user list", error);
      throw new Error("Failed to create user list: " + error.message);
    }
  },

  deleteUserList: async (_, { id }, { user }) => {
    requireAuth(user, "You must be logged in to delete a list");

    try {
      const list = await UserList.findById(id);
      if (!list) {
        throw new Error("List not found");
      }

      requireOwnership(user, list, "owner", {
        allowAdmin: false,
        message: "You don't have permission to delete this list",
      });

      // Everything the list held stops being saved by it, so the counters have
      // to come down with it. Without this, deleting a list of twenty recipes
      // leaves twenty inflated saveCounts ranking content nobody has saved.
      //
      // The delete itself decides who adjusts. Two concurrent requests both
      // pass the ownership check above, but only one actually removes the
      // document — and only that one may touch the counters, or a single
      // deletion decrements twice. Take the membership from the returned
      // document rather than the earlier read for the same reason.
      const deleted = await UserList.findOneAndDelete({ _id: id });

      if (!deleted) {
        // Someone else deleted it between the read and here. The list is gone
        // either way, so this is the caller's desired end state; the request
        // that won the race owns the counter adjustment.
        //
        // Note the asymmetry this creates, deliberately: a concurrent loser
        // gets `true`, while a request that arrives after the list is already
        // gone fails the findById guard above and throws "List not found".
        // Returning true from that guard instead would make a typo'd id look
        // like a successful delete, which is worse than the inconsistency.
        return true;
      }

      await Promise.all([
        adjustSaveCounts(Preset, deleted.presets ?? [], -1),
        adjustSaveCounts(FilmSim, deleted.filmSims ?? [], -1),
      ]);

      return true;
    } catch (error) {
      logger.error("Error deleting user list", error);
      throw error;
    }
  },

  removeFromUserList: async (
    _,
    { listId, presetId, filmSimId },
    { user }
  ) => {
    requireAuth(user, "You must be logged in to modify lists");

    try {
      const list = await UserList.findById(listId);
      if (!list) {
        throw new Error("List not found");
      }

      requireOwnership(user, list, "owner", {
        allowAdmin: false,
        message: "You don't have permission to modify this list",
      });

      // Only count a removal that actually removes something, so a repeated
      // "remove" cannot push saveCount below the real membership count.
      const removedPreset = presetId && isMember(list.presets, presetId);
      const removedFilmSim = filmSimId && isMember(list.filmSims, filmSimId);

      if (presetId) {
        list.presets = list.presets.filter(
          (id) => id.toString() !== presetId
        );
      }
      if (filmSimId) {
        list.filmSims = list.filmSims.filter(
          (id) => id.toString() !== filmSimId
        );
      }

      await list.save();

      await Promise.all([
        removedPreset ? adjustSaveCounts(Preset, [presetId], -1) : null,
        removedFilmSim ? adjustSaveCounts(FilmSim, [filmSimId], -1) : null,
      ]);

      const updatedList = await UserList.findById(listId)
        .populate({
          path: "presets",
          select: "id title slug afterImage",
          populate: {
            path: "afterImage",
            select: "id url",
          },
        })
        .populate({
          path: "filmSims",
          select: "id name slug sampleImages",
          populate: {
            path: "sampleImages",
            select: "id url",
          },
        })
        .populate("owner", "id username");

      if (!updatedList) {
        throw new Error("Failed to fetch updated list");
      }

      return serializeUserListDetail(updatedList);
    } catch (error) {
      logger.error("Error removing item from list", error);
      throw error;
    }
  },

  addToUserList: async (_, { listId, presetIds, filmSimIds }, { user }) => {
    requireAuth(user, "You must be logged in to modify lists");

    try {
      const list = await UserList.findById(listId);
      if (!list) {
        throw new Error("List not found");
      }

      requireOwnership(user, list, "owner", {
        allowAdmin: false,
        message: "You don't have permission to modify this list",
      });

      // Only the genuinely new members are appended and counted. The old code
      // de-duplicated with `new Set([...list.presets, ...presetIds])`, which
      // cannot see that an ObjectId and its id string are the same member —
      // so re-confirming "Add to list" both duplicated the entry and would
      // have inflated saveCount.
      const addedPresets = membersToAdd(list.presets, presetIds);
      const addedFilmSims = membersToAdd(list.filmSims, filmSimIds);

      // Someone else's draft can't be saved: it's invisible to this user.
      if (addedFilmSims.length) {
        const visibleCount = await FilmSim.countDocuments({
          _id: { $in: addedFilmSims },
          ...visibleFilmSimClause(user),
        });
        if (visibleCount !== addedFilmSims.length) {
          throw new UserInputError("Film simulation not found");
        }
      }

      if (addedPresets.length) list.presets.push(...addedPresets);
      if (addedFilmSims.length) list.filmSims.push(...addedFilmSims);

      await list.save();

      await Promise.all([
        adjustSaveCounts(Preset, addedPresets, 1),
        adjustSaveCounts(FilmSim, addedFilmSims, 1),
      ]);

      // Tell the creators. Only the genuinely new members count.
      const [savedPresets, savedFilmSims] = await Promise.all([
        addedPresets.length
          ? Preset.find({ _id: { $in: addedPresets } }).select("title slug creator")
          : [],
        addedFilmSims.length
          ? FilmSim.find({ _id: { $in: addedFilmSims } }).select("name slug creator")
          : [],
      ]);
      await Promise.all([
        notifySaves({ items: savedPresets, kind: "PRESET", actor: user, listIsPublic: list.isPublic }),
        notifySaves({ items: savedFilmSims, kind: "FILMSIM", actor: user, listIsPublic: list.isPublic }),
      ]);

      const updatedList = await UserList.findById(listId)
        .populate({
          path: "presets",
          select: "id title slug afterImage",
          populate: {
            path: "afterImage",
            select: "id url",
          },
        })
        .populate({
          path: "filmSims",
          select: "id name slug sampleImages",
          populate: {
            path: "sampleImages",
            select: "id url",
          },
        })
        .populate("owner", "id username");

      if (!updatedList) {
        throw new Error("Failed to fetch updated list");
      }

      return serializeUserListDetail(updatedList);
    } catch (error) {
      logger.error("Error adding to list", error);
      throw error;
    }
  },

  updateUserList: async (_, { id, input }, { user }) => {
    requireAuth(user, "You must be logged in to update a list");

    const list = await UserList.findById(id);
    if (!list) {
      throw new Error("List not found");
    }

    requireOwnership(user, list, "owner", {
      allowAdmin: false,
      message: "You can only update your own lists",
    });

    const updatedList = await UserList.findByIdAndUpdate(
      id,
      {
        $set: {
          name: input.name,
          description: input.description,
          isPublic: input.isPublic,
        },
      },
      { new: true }
    ).populate("owner", "_id username avatar");

    if (!updatedList) {
      throw new Error("Failed to update list");
    }

    return {
      id: updatedList._id.toString(),
      name: updatedList.name,
      description: updatedList.description,
      isPublic: updatedList.isPublic,
      isFeatured: updatedList.isFeatured,
      owner: {
        id: updatedList.owner._id.toString(),
        username: updatedList.owner.username,
        avatar: updatedList.owner.avatar,
      },
    };
  },

  featureUserList: async (_, { id }, { user }) => {
    requireAdmin(user, "Only administrators can feature lists");
    // First, unfeature all other lists
    await UserList.updateMany(
      { _id: { $ne: id } },
      { $set: { isFeatured: false } }
    );
    // Then feature the selected list
    const updated = await UserList.findByIdAndUpdate(
      id,
      { $set: { isFeatured: true } },
      { new: true }
    ).populate("owner", "_id username avatar");
    if (!updated) throw new Error("List not found");
    return {
      id: updated._id.toString(),
      name: updated.name,
      description: updated.description,
      isPublic: updated.isPublic,
      isFeatured: updated.isFeatured,
      owner: {
        id: updated.owner._id.toString(),
        username: updated.owner.username,
        avatar: updated.owner.avatar,
      },
    };
  },

  unfeatureUserList: async (_, { id }, { user }) => {
    requireAdmin(user, "Only administrators can remove featured status");
    const updated = await UserList.findByIdAndUpdate(
      id,
      { $set: { isFeatured: false } },
      { new: true }
    ).populate("owner", "_id username avatar");
    if (!updated) throw new Error("List not found");
    return {
      id: updated._id.toString(),
      name: updated.name,
      description: updated.description,
      isPublic: updated.isPublic,
      isFeatured: updated.isFeatured,
      owner: {
        id: updated.owner._id.toString(),
        username: updated.owner.username,
        avatar: updated.owner.avatar,
      },
    };
  },
};
