/**
 * Server-side deletion of Cloudinary assets.
 *
 * Uploads go straight from the browser with an unsigned preset, so the
 * server only needs Cloudinary for deleting. That takes the account's API
 * secret, which is optional: without CLOUDINARY_CLOUD_NAME,
 * CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET the file is kept and the
 * caller carries on. Removing a photo from VISOR never fails because the
 * file could not be removed from Cloudinary.
 */
const { createLogger } = require("./logger");

const logger = createLogger("cloudinary");

const credentials = () => {
  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = process.env;
  return cloud_name && api_key && api_secret
    ? { cloud_name, api_key, api_secret }
    : null;
};

const isConfigured = () => credentials() !== null;

/**
 * Delete one image from Cloudinary.
 * @param {string} publicId the asset's public_id, as stored on Image
 * @returns {Promise<{deleted: boolean, reason?: string}>}
 */
const destroyImage = async (publicId) => {
  if (!publicId) return { deleted: false, reason: "no publicId" };

  const config = credentials();
  if (!config) {
    logger.warn(
      `Kept Cloudinary asset ${publicId}: CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET are not set`
    );
    return { deleted: false, reason: "not configured" };
  }

  try {
    // Required lazily so environments without credentials never load the SDK.
    const { v2: cloudinary } = require("cloudinary");
    const result = await cloudinary.uploader.destroy(publicId, {
      ...config,
      resource_type: "image",
      invalidate: true,
    });
    // "not found" means it is already gone, which is the outcome we wanted.
    const deleted = result?.result === "ok" || result?.result === "not found";
    if (!deleted) {
      logger.warn(`Cloudinary kept ${publicId}: ${result?.result}`);
    }
    return { deleted, reason: deleted ? undefined : result?.result };
  } catch (error) {
    logger.error(`Could not delete Cloudinary asset ${publicId}`, error);
    return { deleted: false, reason: error.message };
  }
};

/**
 * The public id of an image in this app's Cloudinary account, or null when
 * the URL is not one (another host, another cloud, not an image upload).
 */
const cloudinaryPublicId = (imageUrl) => {
  let url;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") return null;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  // /<cloud>/image/upload/[transformations/][v123/]<public id>.<ext>
  const match = url.pathname.match(/^\/([^/]+)\/image\/upload\/(.+)$/);
  if (!match || (cloud && match[1] !== cloud)) return null;
  const rest = match[2].replace(/^(?:[^/]*,[^/]*\/)*/, "").replace(/^v\d+\//, "");
  const publicId = rest.replace(/\.[a-z0-9]+$/i, "");
  return publicId || null;
};

module.exports = { destroyImage, isConfigured, cloudinaryPublicId };
