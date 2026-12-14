// "N drafts are waiting for a photo": a reminder for drafts made over a week
// ago that still have no photo. There is no scheduler on the server, so the
// check runs when the app asks for the unread count (on load and when it
// polls), at most once per member every few hours, and the notification
// itself (with its phone push) at most once a week.

const FilmSim = require("../models/FilmSim");
const Preset = require("../models/Preset");
const Notification = require("../models/Notification");
const { notify } = require("./notify");
const { createLogger } = require("./logger");

const logger = createLogger("draftNudge");

const DAY = 24 * 60 * 60 * 1000;
const WAIT = 7 * DAY; // a draft gets a week before it's mentioned
const REPEAT = 7 * DAY; // and the reminder comes at most weekly
const CHECK_EVERY = 6 * 60 * 60 * 1000;

const lastChecked = new Map();

/** Drafts made before `cutoff` with no photo yet. */
const staleDrafts = async (userId, cutoff) => {
  const mine = { creator: userId, isPublic: false, createdAt: { $lt: cutoff } };
  const [filmSims, presets] = await Promise.all([
    FilmSim.countDocuments({
      ...mine,
      $or: [{ sampleImages: { $exists: false } }, { sampleImages: { $size: 0 } }],
    }),
    Preset.countDocuments({ ...mine, afterImage: null }),
  ]);
  return filmSims + presets;
};

const nudgeAboutDrafts = async (userId, now = new Date()) => {
  try {
    const waiting = await staleDrafts(userId, new Date(now - WAIT));
    if (!waiting) return null;

    const recent = await Notification.exists({
      recipientId: userId,
      type: "DRAFTS",
      createdAt: { $gt: new Date(now - REPEAT) },
    });
    if (recent) return null;

    return notify({
      type: "DRAFTS",
      recipientId: userId,
      title:
        waiting === 1
          ? "A draft is waiting for a photo"
          : `${waiting} drafts are waiting for a photo`,
      message: "Add a photo, then publish when it's ready.",
      link: `/profile/${userId}?drafts=1`,
    });
  } catch (error) {
    logger.error("Error checking drafts", error);
    return null;
  }
};

/** Fire-and-forget, throttled per member in this process. */
const maybeNudgeAboutDrafts = (userId) => {
  const key = String(userId);
  const at = lastChecked.get(key) || 0;
  if (Date.now() - at < CHECK_EVERY) return;
  lastChecked.set(key, Date.now());
  nudgeAboutDrafts(userId);
};

module.exports = { nudgeAboutDrafts, maybeNudgeAboutDrafts, staleDrafts };
