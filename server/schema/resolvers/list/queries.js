const { ApolloError } = require("apollo-server-express");
const mongoose = require("mongoose");
const UserList = require("../../../models/UserList");
const Preset = require("../../../models/Preset");
const FilmSim = require("../../../models/FilmSim");
const Tag = require("../../../models/Tag");
const { createLogger } = require("../../../utils/logger");
const { clampPagination } = require("../../../utils/pagination");
const { escapeRegExp } = require("../../../utils/escapeRegExp");
const {
  PUBLIC_ONLY,
  PUBLIC_FILM_SIM,
  visibleItems,
  visibleFilmSims,
} = require("../../../utils/draftVisibility");
const {
  serializeUserListSummary,
  serializeUserListDetail,
} = require("./services/listSerializers");

const logger = createLogger("resolvers:list");

const BROWSE_POPULATE = [
  { path: "owner", select: "id username avatar" },
  {
    path: "presets",
    select: "id title slug afterImage thumbnail sampleImages isPublic creator",
    populate: [{ path: "afterImage", select: "id url" }],
  },
  {
    // compatibleSensors and settings feed the "fits your camera" badge.
    path: "filmSims",
    select:
      "id name slug sampleImages compatibleSensors compatibleCameras settings isPublic creator",
    populate: { path: "sampleImages", select: "id url" },
  },
];

const SORT_ORDER = {
  UPDATED: { updatedAt: -1, _id: -1 },
  NEWEST: { createdAt: -1, _id: -1 },
};

/**
 * One page of public lists in the chosen order. MOST_ITEMS counts presets
 * and film sims together, so it ranks in an aggregation and then loads
 * that page's lists in the ranked order.
 */
const findListPage = async (query, sort, skip, limit) => {
  if (sort === "MOST_ITEMS") {
    const ranked = await UserList.aggregate([
      { $match: query },
      {
        $addFields: {
          itemCount: {
            $add: [
              { $size: { $ifNull: ["$presets", []] } },
              { $size: { $ifNull: ["$filmSims", []] } },
            ],
          },
        },
      },
      { $sort: { itemCount: -1, updatedAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { _id: 1 } },
    ]);
    const ids = ranked.map((r) => String(r._id));
    const docs = await UserList.find({ _id: { $in: ids } }).populate(
      BROWSE_POPULATE
    );
    const byId = new Map(docs.map((d) => [String(d._id), d]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }
  return UserList.find(query)
    .sort(SORT_ORDER[sort] || SORT_ORDER.UPDATED)
    .skip(skip)
    .limit(limit)
    .populate(BROWSE_POPULATE);
};

const emptyPage = (page) => ({
  lists: [],
  totalCount: 0,
  hasNextPage: false,
  hasPreviousPage: page > 1,
});

// VISOR's own collections on the lists page: the tags with the most presets
// and film sims, each with a handful of its most popular items. Camera tags
// are left out; they say what something works on, not what it looks like.
const TAG_COLLECTION_MIN_ITEMS = 3;
const TAG_COLLECTION_ITEMS = 8;

const tagCounts = (Model, match = {}) =>
  Model.aggregate([
    { $match: match },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", n: { $sum: 1 } } },
  ]);

module.exports = {
  tagCollections: async (_, { limit }) => {
    const max = Math.min(Math.max(Number(limit) || 6, 1), 12);
    try {
      const [presetCounts, filmSimCounts] = await Promise.all([
        tagCounts(Preset, PUBLIC_ONLY),
        tagCounts(FilmSim, PUBLIC_FILM_SIM),
      ]);
      const totals = new Map();
      for (const { _id, n } of [...presetCounts, ...filmSimCounts]) {
        const key = String(_id);
        totals.set(key, (totals.get(key) || 0) + n);
      }
      const candidates = [...totals]
        .filter(([, n]) => n >= TAG_COLLECTION_MIN_ITEMS)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const tags = await Tag.find({
        _id: { $in: candidates.map(([id]) => id) },
        category: { $ne: "camera" },
      });
      const byId = new Map(tags.map((t) => [String(t._id), t]));
      const chosen = candidates
        .filter(([id]) => byId.has(id))
        .slice(0, max);

      const popular = { popularityScore: -1, createdAt: -1 };
      return Promise.all(
        chosen.map(async ([id, itemCount]) => {
          const [presets, filmSims] = await Promise.all([
            Preset.find({ tags: id, ...PUBLIC_ONLY })
              .sort(popular)
              .limit(TAG_COLLECTION_ITEMS)
              .select("id title slug afterImage thumbnail")
              .populate({ path: "afterImage", select: "id url" }),
            FilmSim.find({ tags: id, ...PUBLIC_FILM_SIM })
              .sort(popular)
              .limit(TAG_COLLECTION_ITEMS)
              .select("id name slug sampleImages")
              .populate({ path: "sampleImages", select: "id url" }),
          ]);
          return { id: `tag-${id}`, tag: byId.get(id), itemCount, presets, filmSims };
        })
      );
    } catch (error) {
      logger.error("Error building tag collections", error);
      throw new ApolloError(
        "Failed to load collections",
        "INTERNAL_SERVER_ERROR"
      );
    }
  },

  featuredUserLists: async (_, __, { user } = {}) => {
    try {
      const lists = await UserList.find({ isPublic: true, isFeatured: true })
        .sort({ updatedAt: -1 })
        .limit(10)
        .populate("owner", "id username avatar")
        .populate({
          path: "presets",
          select: "id title slug afterImage isPublic creator",
          populate: [{ path: "afterImage", select: "id url" }],
        })
        .populate({
          path: "filmSims",
          select: "id name slug sampleImages isPublic creator",
          populate: { path: "sampleImages", select: "id url" },
        });

      return lists.map((list) => serializeUserListSummary(list, user));
    } catch (error) {
      logger.error("Error fetching featured lists", error);
      throw new ApolloError(
        "Failed to fetch featured lists",
        "INTERNAL_SERVER_ERROR"
      );
    }
  },

  browseUserLists: async (
    _,
    { search = "", page, limit, sort = "UPDATED", ownerId },
    { user } = {}
  ) => {
    try {
      const { page: safePage, limit: safeLimit, skip } = clampPagination(
        page,
        limit
      );

      // Build base query for public lists only
      let query = { isPublic: true };
      if (ownerId) {
        if (!mongoose.Types.ObjectId.isValid(ownerId)) {
          return emptyPage(safePage);
        }
        query.owner = new mongoose.Types.ObjectId(ownerId);
      }

      // If there's a search term, we need to search across multiple fields
      if (search && search.trim().length > 0) {
        const searchTerm = search.trim();
        const searchRegex = new RegExp(escapeRegExp(searchTerm), "i");

        // Find matching presets by title or tags
        const matchingPresets = await Preset.find({
          $or: [{ title: searchRegex }],
          ...PUBLIC_ONLY,
        }).select("_id");

        const matchingPresetIds = matchingPresets.map((p) => p._id);

        // Find matching film sims by name
        const matchingFilmSims = await FilmSim.find({
          name: searchRegex,
          ...PUBLIC_FILM_SIM,
        }).select("_id");

        const matchingFilmSimIds = matchingFilmSims.map((f) => f._id);

        // Find matching tags
        const matchingTags = await Tag.find({
          $or: [{ name: searchRegex }, { displayName: searchRegex }],
        }).select("_id");

        const matchingTagIds = matchingTags.map((t) => t._id);

        // Find presets that have matching tags
        const presetsWithTags = await Preset.find({
          tags: { $in: matchingTagIds },
          ...PUBLIC_ONLY,
        }).select("_id");

        const presetIdsWithTags = presetsWithTags.map((p) => p._id);

        // Combine all matching preset IDs
        const allMatchingPresetIds = [
          ...new Set([...matchingPresetIds, ...presetIdsWithTags]),
        ];

        // Search in list names, descriptions, or lists containing matching presets/filmsims
        query.$or = [
          { name: searchRegex },
          { description: searchRegex },
          { presets: { $in: allMatchingPresetIds } },
          { filmSims: { $in: matchingFilmSimIds } },
        ];
      }

      const [lists, totalCount] = await Promise.all([
        findListPage(query, sort, skip, safeLimit),
        UserList.countDocuments(query),
      ]);

      const formattedLists = lists.map((list) =>
        serializeUserListSummary(list, user)
      );

      return {
        lists: formattedLists,
        totalCount,
        hasNextPage: skip + safeLimit < totalCount,
        hasPreviousPage: safePage > 1,
      };
    } catch (error) {
      logger.error("Error browsing user lists", error);
      throw new ApolloError(
        "Failed to browse user lists",
        "INTERNAL_SERVER_ERROR"
      );
    }
  },

  getUserLists: async (_, { userId }, { user } = {}) => {
    try {
      const lists = await UserList.find({ owner: userId })
        .populate("owner", "id username avatar")
        .populate({
          path: "presets",
          select: "id title slug afterImage isPublic creator",
          populate: {
            path: "afterImage",
            select: "id url",
          },
        })
        .populate({
          path: "filmSims",
          select: "id name slug sampleImages isPublic creator",
          populate: {
            path: "sampleImages",
            select: "id url",
          },
        });

      return lists.map((list) => {
        const listObj = list.toObject();
        return {
          ...listObj,
          id: listObj._id.toString(),
          // A deleted owner leaves an unpopulated id; keep the id either way.
          owner: {
            id: (listObj.owner?._id || listObj.owner).toString(),
            username: listObj.owner?.username || "",
            avatar: listObj.owner?.avatar || null,
          },
          presets:
            visibleItems(listObj.presets, user).map((preset) => ({
              ...preset,
              id: preset._id.toString(),
              afterImage:
                preset.afterImage && preset.afterImage._id
                  ? preset.afterImage
                  : null,
            })) || [],
          filmSims: visibleFilmSims(listObj.filmSims, user).map(
            (filmSim) => ({
              ...filmSim,
              id: filmSim._id.toString(),
              sampleImages: filmSim.sampleImages || [],
            })
          ),
        };
      });
    } catch (error) {
      logger.error("Error getting user lists", error);
      throw new ApolloError(
        "Failed to get user lists",
        "INTERNAL_SERVER_ERROR"
      );
    }
  },

  getUserList: async (_, { id }, { user } = {}) => {
    try {
      const list = await UserList.findById(id)
        .populate({
          path: "presets",
          select: "id title slug afterImage isPublic creator",
          populate: {
            path: "afterImage",
            select: "id url",
          },
        })
        .populate({
          path: "filmSims",
          select: "id name slug sampleImages isPublic creator",
          populate: {
            path: "sampleImages",
            select: "id url",
          },
        })
        .populate("owner", "id username");

      if (!list) {
        throw new ApolloError("List not found", "NOT_FOUND");
      }

      return serializeUserListDetail(list, user);
    } catch (error) {
      logger.error("Error getting user list", error);
      if (
        error instanceof ApolloError &&
        error.extensions.code === "NOT_FOUND"
      ) {
        throw error;
      }
      throw new ApolloError(
        "Failed to get user list",
        "INTERNAL_SERVER_ERROR"
      );
    }
  },
};
