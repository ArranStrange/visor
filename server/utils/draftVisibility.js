// A film sim or preset with isPublic: false is a draft: its creator can see
// it, use it in their lists and loadouts, and publish it when it's ready.
// Everyone else is shown nothing, as though it didn't exist.
//
const crypto = require("crypto");

// Documents written before drafts existed have no isPublic value and count as
// public, so the query uses $ne rather than an equality on true.

const PUBLIC_ONLY = Object.freeze({ isPublic: { $ne: false } });

const isDraft = (filmSim) => Boolean(filmSim) && filmSim.isPublic === false;

const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");

/** Constant-time match of a preview link's token against the draft's. */
const previewMatches = (item, preview) => {
  if (typeof preview !== "string" || !item?.previewToken) return false;
  const a = Buffer.from(preview);
  const b = Buffer.from(item.previewToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

/** A fresh unguessable token for a draft's preview link. */
const newPreviewToken = () => crypto.randomBytes(18).toString("base64url");

/**
 * May `viewer` (the request's user, or null) see this film sim or preset?
 * `preview` is the token from a preview link, which opens that one draft.
 */
const canSee = (item, viewer, preview) => {
  if (!item) return false;
  if (!isDraft(item)) return true;
  if (previewMatches(item, preview)) return true;
  if (!viewer) return false;
  if (viewer.isAdmin) return true;
  return idOf(item.creator) === idOf(viewer);
};

/** May `viewer` edit this item (its creator, or an admin)? */
const canManage = (item, viewer) =>
  Boolean(item && viewer) &&
  (Boolean(viewer.isAdmin) || idOf(item.creator) === idOf(viewer));

/**
 * The previewToken field: only its creator (or an admin) is ever sent it,
 * so a preview link can't be read off a public page.
 */
const resolvePreviewToken = (item, _, { user } = {}) =>
  canManage(item, user) ? item.previewToken ?? null : null;

/** Drop the items `viewer` may not see from a populated list. */
const visibleItems = (items, viewer) =>
  (items || []).filter((item) => canSee(item, viewer));

/**
 * When a recipe first goes public. Newest sorts by this, so a draft published
 * weeks after it was made still arrives at the top. Never moved once set, so
 * unpublishing and republishing can't bump a recipe back up.
 */
const publishedAtFor = (doc, isPublic) =>
  isPublic !== false && !doc?.publishedAt ? new Date() : doc?.publishedAt ?? null;

module.exports = {
  PUBLIC_ONLY,
  isDraft,
  canSee,
  canManage,
  visibleItems,
  publishedAtFor,
  newPreviewToken,
  resolvePreviewToken,
  // Film-sim names kept for the call sites that read better with them.
  PUBLIC_FILM_SIM: PUBLIC_ONLY,
  canSeeFilmSim: canSee,
  visibleFilmSims: visibleItems,
};
