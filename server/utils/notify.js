const Notification = require("../models/Notification");
const User = require("../models/User");
const { escapeRegExp } = require("./escapeRegExp");
const { createLogger } = require("./logger");
const push = require("./push");

const logger = createLogger("notifications");

/**
 * Every notification is created here, on the server, as a side effect of the
 * action it is about. The browser used to create them after the fact through
 * a public mutation; that let anyone send anyone anything, and every reply
 * notification failed to save anyway (it sent a timestamp as the post id).
 *
 * Nothing in here throws. A notification is never worth failing the like,
 * save or post that caused it, so errors are logged and swallowed.
 */

// Which member setting silences which kind. Kinds not listed (admin changes
// to your work, report outcomes) always come through.
const SETTING_BY_TYPE = {
  DISCUSSION_REPLY: "replies",
  DISCUSSION_OWNER_REPLY: "replies",
  MENTION: "mentions",
  LIKE: "likes",
  SAVE: "saves",
  DRAFTS: "drafts",
};

const MAX_ACTORS = 20;
const EXCERPT_LENGTH = 100;
const MAX_MENTIONS = 10;

const sameId = (a, b) => a != null && b != null && String(a) === String(b);

const excerpt = (text) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > EXCERPT_LENGTH
    ? `${clean.slice(0, EXCERPT_LENGTH).trimEnd()}…`
    : clean;
};

const KIND_LABEL = { PRESET: "preset", FILMSIM: "film sim" };

/** { type, id, title, slug } for a preset or film sim document. */
const linkedItemFor = (doc, kind) => ({
  type: kind,
  id: doc._id,
  title: kind === "FILMSIM" ? doc.name : doc.title,
  slug: doc.slug,
});

const itemPath = (item) => {
  if (!item?.slug) return null;
  return item.type === "FILMSIM" ? `/filmsim/${item.slug}` : `/preset/${item.slug}`;
};

/** "mariana", "mariana and leo", "mariana and 3 others", or "Someone". */
const whoPhrase = (names, count) => {
  if (!names.length) return count > 1 ? `${count} people` : "Someone";
  const others = count - 1;
  if (others <= 0) return names[0];
  if (others === 1 && names[1]) return `${names[0]} and ${names[1]}`;
  return `${names[0]} and ${others} ${others === 1 ? "other" : "others"}`;
};

const usernamesFor = async (ids) => {
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids } }, "username");
  const byId = new Map(users.map((u) => [String(u._id), u.username]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean);
};

const loadRecipient = (recipientId) =>
  User.findOne({ _id: recipientId, deletedAt: null }).select(
    "+pushSubscriptions notificationSettings"
  );

const wants = (recipient, type) => {
  const setting = SETTING_BY_TYPE[type];
  return !setting || recipient.notificationSettings?.[setting] !== false;
};

const sendPush = async (recipient, notification) => {
  try {
    if (recipient.notificationSettings?.push === false) return;
    if (!recipient.pushSubscriptions?.length) return;

    const unread = await Notification.countDocuments({
      recipientId: recipient._id,
      isRead: false,
    });
    const gone = await push.sendToSubscriptions(recipient.pushSubscriptions, {
      title: notification.title,
      body: notification.message,
      url: notification.link || "/notifications",
      tag: notification.groupKey || String(notification._id),
      badge: unread,
    });
    if (gone.length) {
      await User.updateOne(
        { _id: recipient._id },
        { $pull: { pushSubscriptions: { endpoint: { $in: gone } } } }
      );
    }
  } catch (error) {
    logger.error("Error sending push", error);
  }
};

/**
 * Create a notification, or fold it into an unread one with the same
 * groupKey.
 *
 * @param {object} input
 * @param {string} input.type
 * @param {*} input.recipientId
 * @param {*} [input.senderId]
 * @param {string} [input.title]   fixed title (ungrouped)
 * @param {string} [input.message] fixed message (ungrouped)
 * @param {string} [input.groupKey]
 * @param {boolean} [input.distinctActors] count people, not events
 * @param {boolean} [input.named] may the sender be named in a grouped title
 * @param {Function} [input.describe] ({ count, names }) => { title, message }
 * @returns {Promise<import("mongoose").Document|null>}
 */
const notify = async (input) => {
  try {
    const {
      type,
      recipientId,
      senderId = null,
      discussionId,
      postId,
      linkedItem,
      link = itemPath(linkedItem),
      groupKey = null,
      distinctActors = false,
      named = true,
      describe,
    } = input;

    if (!recipientId || sameId(recipientId, senderId)) return null;

    const recipient = await loadRecipient(recipientId);
    if (!recipient || !wants(recipient, type)) return null;

    const now = new Date();
    let notification = groupKey
      ? await Notification.findOne({ recipientId, groupKey, isRead: false })
      : null;

    if (notification) {
      const seen = senderId && notification.actorIds.some((id) => sameId(id, senderId));
      if (distinctActors && seen) return notification; // nothing new to say

      notification.count += 1;
      notification.activityAt = now;
      if (senderId) {
        notification.senderId = senderId;
        if (!seen) {
          notification.actorIds = [senderId, ...notification.actorIds].slice(0, MAX_ACTORS);
        }
      }
      if (postId) notification.postId = postId;
    } else {
      notification = new Notification({
        type,
        recipientId,
        senderId,
        discussionId,
        postId,
        linkedItem,
        link,
        groupKey,
        count: 1,
        actorIds: senderId ? [senderId] : [],
        activityAt: now,
        title: input.title || "New notification",
        message: input.message || " ",
      });
    }

    if (describe) {
      const namedIds = notification.namedActorIds || [];
      if (senderId && named && !namedIds.some((id) => sameId(id, senderId))) {
        notification.namedActorIds = [senderId, ...namedIds].slice(0, MAX_ACTORS);
      }
      const names = await usernamesFor((notification.namedActorIds || []).slice(0, 2));
      const text = describe({ count: notification.count, names });
      notification.title = text.title;
      notification.message = text.message || " ";
    }

    await notification.save();
    await sendPush(recipient, notification);
    return notification;
  } catch (error) {
    logger.error("Error creating notification", error);
    return null;
  }
};

/** The members named with @username in a piece of text. */
const findMentionedUsers = async (content) => {
  const names = new Set();
  const pattern = /(^|[^A-Za-z0-9_@])@([A-Za-z0-9_.-]{2,30})/g;
  let match;
  while ((match = pattern.exec(String(content || ""))) && names.size < MAX_MENTIONS) {
    names.add(match[2].replace(/[.-]+$/, ""));
  }
  if (!names.size) return [];

  return User.find(
    {
      deletedAt: null,
      $or: [...names].map((name) => ({
        username: new RegExp(`^${escapeRegExp(name)}$`, "i"),
      })),
    },
    "username"
  );
};

const loadDiscussionItem = async (discussion) => {
  try {
    const kind = discussion.linkedTo?.type === "filmsim" ? "FILMSIM" : "PRESET";
    const model = require(kind === "FILMSIM" ? "../models/FilmSim" : "../models/Preset");
    const doc = await model.findById(discussion.linkedTo?.refId).select("title name slug");
    return doc ? linkedItemFor(doc, kind) : undefined;
  } catch {
    return undefined;
  }
};

const notifyMentions = async ({ content, author, discussion, postId, linkedItem, alreadyNotified }) => {
  const mentioned = await findMentionedUsers(content);
  const notified = [];
  await Promise.all(
    mentioned.map(async (member) => {
      if (sameId(member._id, author.id) || alreadyNotified?.has(String(member._id))) return;
      const result = await notify({
        type: "MENTION",
        recipientId: member._id,
        senderId: author.id,
        discussionId: discussion._id,
        postId,
        linkedItem,
        link: `/discussions/${discussion._id}`,
        title: `${author.username} mentioned you`,
        message: excerpt(content),
      });
      if (result) notified.push(String(member._id));
    })
  );
  return notified;
};

/**
 * A new top-level post: the discussion's owner and followers hear about it,
 * collapsed per thread while unread; anyone @mentioned gets a mention instead.
 */
const notifyNewPost = async ({ discussion, post, author }) => {
  try {
    const linkedItem = await loadDiscussionItem(discussion);
    const title = linkedItem?.title || discussion.title;

    // Mentions first, so a mentioned follower gets the mention, not both.
    const mentioned = new Set(
      await notifyMentions({
        content: post.content,
        author,
        discussion,
        postId: post._id,
        linkedItem,
      })
    );

    const recipients = new Map();
    recipients.set(String(discussion.createdBy), "DISCUSSION_OWNER_REPLY");
    for (const follower of discussion.followers || []) {
      const key = String(follower._id || follower);
      if (!recipients.has(key)) recipients.set(key, "DISCUSSION_REPLY");
    }

    await Promise.all(
      [...recipients].map(([recipientId, type]) => {
        if (sameId(recipientId, author.id) || mentioned.has(recipientId)) return null;
        const isOwner = type === "DISCUSSION_OWNER_REPLY";
        return notify({
          type,
          recipientId,
          senderId: author.id,
          discussionId: discussion._id,
          postId: post._id,
          linkedItem,
          link: `/discussions/${discussion._id}`,
          groupKey: `thread:${discussion._id}`,
          describe: ({ count, names }) =>
            count > 1
              ? {
                  title: `${count} new replies in ${title}`,
                  message: `${author.username}: ${excerpt(post.content)}`,
                }
              : {
                  title: isOwner
                    ? `${names[0] || author.username} commented on your ${
                        KIND_LABEL[linkedItem?.type] || "discussion"
                      }`
                    : `${names[0] || author.username} replied in ${title}`,
                  message: excerpt(post.content),
                },
        });
      })
    );
  } catch (error) {
    logger.error("Error notifying about a new post", error);
  }
};

/** A reply to someone's post tells that person, plus anyone @mentioned. */
const notifyNewReply = async ({ discussion, post, reply, author }) => {
  try {
    const linkedItem = await loadDiscussionItem(discussion);
    const mentioned = new Set(
      await notifyMentions({
        content: reply.content,
        author,
        discussion,
        postId: post._id,
        linkedItem,
      })
    );
    if (mentioned.has(String(post.userId))) return;

    await notify({
      type: "DISCUSSION_REPLY",
      recipientId: post.userId,
      senderId: author.id,
      discussionId: discussion._id,
      postId: post._id,
      linkedItem,
      link: `/discussions/${discussion._id}`,
      title: `${author.username} replied to your comment`,
      message: excerpt(reply.content),
    });
  } catch (error) {
    logger.error("Error notifying about a reply", error);
  }
};

/** Someone liked a preset or film sim: tell its creator, grouped while unread. */
const notifyLike = ({ item, kind, actor }) => {
  const linkedItem = linkedItemFor(item, kind);
  return notify({
    type: "LIKE",
    recipientId: item.creator,
    senderId: actor.id,
    linkedItem,
    groupKey: `like:${item._id}`,
    distinctActors: true,
    describe: ({ count, names }) => ({
      title: `${whoPhrase(names, count)} liked ${linkedItem.title}`,
      message: `${count === 1 ? "A new like" : `${count} new likes`} on your ${KIND_LABEL[kind]}`,
    }),
  });
};

/**
 * Presets or film sims were saved to a list. A save to a private list is
 * counted but never names the person, and the list is never named.
 */
const notifySaves = async ({ items, kind, actor, listIsPublic }) => {
  await Promise.all(
    items.map((item) => {
      const linkedItem = linkedItemFor(item, kind);
      return notify({
        type: "SAVE",
        recipientId: item.creator,
        senderId: actor.id,
        linkedItem,
        groupKey: `save:${item._id}`,
        distinctActors: true,
        named: !!listIsPublic,
        describe: ({ count, names }) => ({
          title: `${whoPhrase(names, count)} saved ${linkedItem.title}`,
          message: `${count === 1 ? "Saved to a list" : `Saved to ${count} lists`}`,
        }),
      });
    })
  );
};

/**
 * An admin changed someone else's preset or film sim. `removed` means the
 * content itself is gone, so the notification carries no link to it.
 */
const notifyAdminChange = ({ actor, item, kind, action, removed = false }) => {
  if (!item || sameId(item.creator, actor.id)) return null;
  const linkedItem = removed ? undefined : linkedItemFor(item, kind);
  const title = kind === "FILMSIM" ? item.name : item.title;
  return notify({
    type: "ADMIN_ACTION",
    recipientId: item.creator,
    linkedItem,
    link: removed ? null : itemPath(linkedItemFor(item, kind)),
    title: `An admin ${action} your ${KIND_LABEL[kind]}`,
    message: `"${title}"`,
  });
};

const REASON_TEXT = {
  SPAM: "spam",
  STOLEN_CONTENT: "stolen content",
  INAPPROPRIATE: "inappropriate content",
  ABUSE: "abuse",
  OTHER: "breaking the community rules",
};

const TARGET_LABEL = {
  PRESET: "preset",
  FILMSIM: "film sim",
  IMAGE: "photo",
  DISCUSSION_POST: "comment",
};

const ownerOfReportTarget = async (report) => {
  const { targetType, targetId } = report;
  if (targetType === "PRESET") {
    return (await require("../models/Preset").findById(targetId).select("creator"))?.creator;
  }
  if (targetType === "FILMSIM") {
    return (await require("../models/FilmSim").findById(targetId).select("creator"))?.creator;
  }
  if (targetType === "IMAGE") {
    return (await require("../models/Image").findById(targetId).select("uploader"))?.uploader;
  }
  if (targetType === "DISCUSSION_POST") {
    const discussion = await require("../models/Discussion")
      .findOne({ "posts._id": targetId })
      .select("posts._id posts.userId");
    return discussion?.posts.id(targetId)?.userId;
  }
  return null;
};

/** A report left the queue: tell the reporter, and the creator if actioned. */
const notifyReportResolved = async (report) => {
  try {
    const label = TARGET_LABEL[report.targetType] || "content";
    const actioned = report.status === "ACTIONED";
    await notify({
      type: "REPORT_UPDATE",
      recipientId: report.reporter?._id || report.reporter,
      title: "Thanks for your report",
      message: actioned
        ? `We've taken action on the ${label} you reported.`
        : `We looked at the ${label} you reported and decided it can stay.`,
    });

    if (actioned) {
      const ownerId = await ownerOfReportTarget(report);
      if (ownerId && !sameId(ownerId, report.reporter?._id || report.reporter)) {
        await notify({
          type: "REPORT_UPDATE",
          recipientId: ownerId,
          title: `Your ${label} was reported`,
          message: `It was reported for ${
            REASON_TEXT[report.reason] || "breaking the rules"
          }, and an admin has taken action.`,
        });
      }
    }
  } catch (error) {
    logger.error("Error notifying about a resolved report", error);
  }
};

/** Content is gone, so notifications pointing at it would lead nowhere. */
const removeNotificationsFor = async ({ itemId, discussionId, postId }) => {
  try {
    const or = [];
    if (itemId) or.push({ "linkedItem.id": itemId });
    if (discussionId) or.push({ discussionId });
    if (postId) or.push({ postId });
    if (!or.length) return 0;
    const result = await Notification.deleteMany({ $or: or });
    return result.deletedCount ?? 0;
  } catch (error) {
    logger.error("Error removing notifications", error);
    return 0;
  }
};

module.exports = {
  notify,
  notifyNewPost,
  notifyNewReply,
  notifyLike,
  notifySaves,
  notifyAdminChange,
  notifyReportResolved,
  removeNotificationsFor,
  findMentionedUsers,
  whoPhrase,
};
