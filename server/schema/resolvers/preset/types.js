const User = require("../../../models/User");
const Tag = require("../../../models/Tag");
const FilmSim = require("../../../models/FilmSim");
const Image = require("../../../models/Image");
const { resolveLikers } = require("../../../utils/likes");
const { resolvePreviewToken } = require("../../../utils/draftVisibility");

module.exports = {
  creator: async (preset) => await User.findById(preset.creator),
  tags: async (preset) => await Tag.find({ _id: { $in: preset.tags } }),
  filmSim: async (preset) => await FilmSim.findById(preset.filmSim),
  likes: resolveLikers,
  previewToken: resolvePreviewToken,
  // $in returns documents in index order, not array order; keep the
  // preset's order so the photo grid is stable.
  sampleImages: async (preset) => {
    const ids = (preset.sampleImages || []).map((img) =>
      String(img && img._id ? img._id : img)
    );
    const images = await Image.find({ _id: { $in: ids } });
    const byId = new Map(images.map((img) => [String(img._id), img]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  },
};
