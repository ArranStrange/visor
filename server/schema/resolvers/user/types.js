const User = require("../../../models/User");
const { visibleFilmSimClause } = require("../filmSim/services/visibility");

module.exports = {
  presets: async (parent) => {
    const user = await User.findById(parent.id || parent._id).populate({
      path: "uploadedPresets",
      populate: [
        { path: "tags" },
        { path: "creator" },
        { path: "likes" },
        { path: "beforeImage" },
        { path: "afterImage" },
        { path: "sampleImages" },
      ],
    });
    if (!user || !user.uploadedPresets) return [];
    return user.uploadedPresets.map((p) => ({
      ...p.toObject(),
      id: p._id.toString(),
      creator: p.creator
        ? { ...p.creator.toObject(), id: p.creator._id.toString() }
        : null,
      tags:
        p.tags?.map((t) => ({ ...t.toObject(), id: t._id.toString() })) || [],
      likes:
        p.likes?.map((l) => ({ ...l.toObject(), id: l._id.toString() })) ||
        [],
      beforeImage: p.beforeImage
        ? { ...p.beforeImage.toObject(), id: p.beforeImage._id.toString() }
        : null,
      afterImage: p.afterImage
        ? { ...p.afterImage.toObject(), id: p.afterImage._id.toString() }
        : null,
      sampleImages:
        p.sampleImages?.map((i) => ({
          ...i.toObject(),
          id: i._id.toString(),
        })) || [],
    }));
  },
  filmSims: async (parent, _args, { user: viewer } = {}) => {
    const user = await User.findById(parent.id || parent._id).populate({
      path: "uploadedFilmSims",
      // Drafts appear on a profile only for their creator and admins.
      match: visibleFilmSimClause(viewer),
      populate: [
        { path: "tags" },
        { path: "creator" },
        { path: "likes" },
        { path: "sampleImages" },
      ],
    });
    if (!user || !user.uploadedFilmSims) return [];

    return user.uploadedFilmSims.map((f) => ({
      ...f.toObject(),
      id: f._id.toString(),
      creator: f.creator
        ? { ...f.creator.toObject(), id: f.creator._id.toString() }
        : null,
      tags:
        f.tags?.map((t) => ({ ...t.toObject(), id: t._id.toString() })) || [],
      // Was hard-coded to []: FilmSim.likes held a Number, so returning the
      // real value would have thrown "Expected Iterable" against the
      // `likes: [User]` the schema advertises. It is a user list now (#128).
      likes:
        f.likes?.map((l) => ({ ...l.toObject(), id: l._id.toString() })) || [],
      sampleImages:
        f.sampleImages?.map((i) => ({
          ...i.toObject(),
          id: i._id.toString(),
        })) || [],
    }));
  },
};
