const FilmSim = require("../../../models/FilmSim");
const { requireAuth } = require("../../../utils/authHelpers");
const { createLogger } = require("../../../utils/logger");
const { clampPagination } = require("../../../utils/pagination");
const { populateFilmSim } = require("./services/populateFilmSim");
const {
  buildContentSort,
  buildFilmSimListQuery,
} = require("../../../utils/contentFilters");

const {
  PUBLIC_FILM_SIM_CLAUSE,
  canViewFilmSim,
  visibleFilmSimClause,
} = require("./services/visibility");

const logger = createLogger("resolvers:filmSim");

// Browsing and search show published film sims only, to everyone. A lookup
// by id (a list's members) is scoped to the caller instead, so a user still
// sees their own drafts in their own lists.
const visibilityFor = ({ filter, where }, user) => {
  const byIds = !!(where?.ids || filter?.ids || filter?._id);
  return byIds ? visibleFilmSimClause(user) : PUBLIC_FILM_SIM_CLAUSE;
};

module.exports = {
  getFilmSim: async (_, { slug }, { user } = {}) => {
    try {
      const filmSim = await populateFilmSim(FilmSim.findOne({ slug }));

      // A draft reads as "not found" to anyone but its creator and admins,
      // so its existence isn't leaked.
      if (!filmSim || !canViewFilmSim(user, filmSim)) {
        throw new Error("Film simulation not found");
      }

      return filmSim;
    } catch (error) {
      logger.error("Error in getFilmSim", error);
      throw error;
    }
  },

  myFilmSimDrafts: async (_, __, { user } = {}) => {
    requireAuth(user, "You must be logged in to see your drafts");
    return populateFilmSim(
      FilmSim.find({ creator: user._id, isPublic: false }).sort({ createdAt: -1 })
    );
  },

  listFilmSims: async (
    _,
    { filter, where, search, sort, page, limit },
    { user } = {}
  ) => {
    try {
      const { page: safePage, limit: safeLimit, skip } = clampPagination(
        page,
        limit
      );

      const query = {
        $and: [
          await buildFilmSimListQuery({ filter, where, search }),
          visibilityFor({ filter, where }, user),
        ],
      };

      const [filmSims, totalCount] = await Promise.all([
        populateFilmSim(
          FilmSim.find(query)
            .sort(buildContentSort(sort))
            .skip(skip)
            .limit(safeLimit)
        ),
        FilmSim.countDocuments(query),
      ]);

      // Serialize film sims to include id field properly
      const serializedFilmSims = filmSims.map((filmSim) => {
        const filmSimObj = filmSim.toObject();
        return {
          ...filmSimObj,
          id: filmSimObj._id.toString(),
          creator: filmSimObj.creator
            ? {
                ...filmSimObj.creator,
                id:
                  filmSimObj.creator._id?.toString() || filmSimObj.creator.id,
              }
            : null,
          tags: (filmSimObj.tags || []).map((tag) => ({
            ...tag,
            id: tag._id?.toString() || tag.id,
          })),
        };
      });

      const totalPages = Math.ceil(totalCount / safeLimit);
      const hasNextPage = safePage < totalPages;
      const hasPreviousPage = safePage > 1;

      return {
        filmSims: serializedFilmSims,
        totalCount,
        hasNextPage,
        hasPreviousPage,
        currentPage: safePage,
        totalPages,
      };
    } catch (error) {
      logger.error("Error listing film simulations", error);
      throw new Error("Failed to list film simulations: " + error.message);
    }
  },
};
