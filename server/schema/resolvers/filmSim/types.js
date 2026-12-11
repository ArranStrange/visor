const { resolveLikers } = require("../../../utils/likes");

module.exports = {
  // Fall back to the deprecated compatibleCameras field (which historically
  // held sensor names) for documents created before the rename.
  compatibleSensors: (parent) =>
    parent.compatibleSensors?.length
      ? parent.compatibleSensors
      : parent.compatibleCameras || [],
  likes: resolveLikers,
  // Documents that predate drafts may lack the field (lean reads, aggregates);
  // they are published, matching PUBLIC_FILM_SIM_CLAUSE.
  isPublic: (parent) => parent.isPublic !== false,
};
