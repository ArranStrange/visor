const { UserInputError } = require("./errors");
const { requireAuth, requireOwnership } = require("./authHelpers");
const { isDraft, newPreviewToken } = require("./draftVisibility");

/**
 * Turn a draft's private preview link on (always a fresh token, so turning
 * it off and on again retires the old link) or off. Creator or admin only,
 * and only for drafts: a published recipe needs no preview.
 */
const setPreviewLink = async (Model, id, enabled, user, label) => {
  requireAuth(user, "You must be logged in to share a preview");
  const item = await Model.findById(id);
  if (!item) throw new UserInputError(`${label} not found`);
  requireOwnership(user, item, "creator", {
    allowAdmin: true,
    message: "Not authorized to share this draft",
  });
  if (enabled && !isDraft(item)) {
    throw new UserInputError("Only a draft has a preview link");
  }
  item.previewToken = enabled ? newPreviewToken() : null;
  await item.save();
  return item;
};

module.exports = { setPreviewLink };
