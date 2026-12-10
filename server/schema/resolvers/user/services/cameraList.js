const { UserInputError } = require("../../../../utils/errors");
const { findCamera } = require("../../../../constants/fujifilmCameras");

/** More than anyone shoots with; keeps a hostile list from bloating a user. */
const MAX_CAMERAS = 10;

/**
 * Resolve a user's camera list to canonical catalogue names, in their order,
 * with duplicates dropped ("X-T3" and "xt3" are one body). The list drives
 * compatibility verdicts and the sensor filter, so a name that matches
 * nothing is rejected rather than stored. null or [] clears it.
 */
const normalizeMyCameras = (value) => {
  if (value === null) return [];
  if (!Array.isArray(value)) {
    throw new UserInputError("myCameras must be a list of camera names");
  }
  if (value.length > MAX_CAMERAS) {
    throw new UserInputError(`You can save up to ${MAX_CAMERAS} cameras`);
  }
  const names = value.map((entry) => {
    const camera = typeof entry === "string" ? findCamera(entry) : undefined;
    if (!camera) {
      throw new UserInputError(`"${entry}" is not a known Fujifilm camera`);
    }
    return camera.name;
  });
  return [...new Set(names)];
};

module.exports = { normalizeMyCameras, MAX_CAMERAS };
