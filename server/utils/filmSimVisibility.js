// A film sim with isPublic: false is a draft: its creator can see it, use it
// in their lists and loadouts, and publish it when it's ready. Everyone else
// is shown nothing, as though it didn't exist.
//
// Documents written before drafts existed have no isPublic value and count as
// public, so the query uses $ne rather than an equality on true.

const PUBLIC_FILM_SIM = Object.freeze({ isPublic: { $ne: false } });

const isDraft = (filmSim) => Boolean(filmSim) && filmSim.isPublic === false;

const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");

/** May `viewer` (the request's user, or null) see this film sim? */
const canSeeFilmSim = (filmSim, viewer) => {
  if (!filmSim) return false;
  if (!isDraft(filmSim)) return true;
  if (!viewer) return false;
  if (viewer.isAdmin) return true;
  return idOf(filmSim.creator) === idOf(viewer);
};

/** Drop the film sims `viewer` may not see from a populated list. */
const visibleFilmSims = (filmSims, viewer) =>
  (filmSims || []).filter((filmSim) => canSeeFilmSim(filmSim, viewer));

module.exports = { PUBLIC_FILM_SIM, isDraft, canSeeFilmSim, visibleFilmSims };
