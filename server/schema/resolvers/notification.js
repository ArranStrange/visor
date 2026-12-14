const mongoose = require("mongoose");
const Notification = require("../../models/Notification");
const User = require("../../models/User");
const Discussion = require("../../models/Discussion");
const { requireAuth } = require("../../utils/authHelpers");
const { UserInputError } = require("../../utils/errors");
const push = require("../../utils/push");

// Notifications are created only by the server, as a side effect of the
// action they describe (utils/notify). There is deliberately no public
// mutation to create one: it let anyone send any member any text under any
// sender's name.

const MAX_LIMIT = 50;
const MAX_PUSH_SUBSCRIPTIONS = 10;
const { maybeNudgeAboutDrafts } = require("../../utils/draftNudge");

const SETTING_KEYS = ["replies", "mentions", "likes", "saves", "drafts", "push"];

const sameId = (a, b) => a != null && b != null && String(a) === String(b);

const loadOwned = async (user, notificationId) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new UserInputError("Notification not found");
  }
  const notification = await Notification.findById(notificationId);
  if (!notification || !sameId(notification.recipientId, user.id)) {
    // Same answer for "missing" and "someone else's".
    throw new UserInputError("Notification not found");
  }
  return notification;
};

/**
 * Turn a page of notification documents into plain objects with their
 * sender, discussion and post already attached: two reads for the whole page
 * instead of two or three per notification.
 */
const withRelations = async (notifications) => {
  const senderIds = [...new Set(notifications.map((n) => n.senderId).filter(Boolean).map(String))];
  const discussionIds = [
    ...new Set(notifications.map((n) => n.discussionId).filter(Boolean).map(String)),
  ];

  const [senders, discussions] = await Promise.all([
    senderIds.length ? User.find({ _id: { $in: senderIds } }, "username avatar") : [],
    discussionIds.length ? Discussion.find({ _id: { $in: discussionIds } }, "title posts") : [],
  ]);
  const senderById = new Map(senders.map((u) => [String(u._id), u]));
  const discussionById = new Map(discussions.map((d) => [String(d._id), d]));

  return notifications.map((doc) => {
    const discussion = doc.discussionId ? discussionById.get(String(doc.discussionId)) : null;
    return {
      ...doc.toObject(),
      id: String(doc._id),
      sender: doc.senderId ? senderById.get(String(doc.senderId)) || null : null,
      discussion: discussion || null,
      post: discussion && doc.postId ? discussion.posts.id(doc.postId) || null : null,
    };
  });
};

const settingsOf = (user) => {
  const stored = user.notificationSettings || {};
  return Object.fromEntries(SETTING_KEYS.map((key) => [key, stored[key] !== false]));
};

const notificationResolvers = {
  Query: {
    getNotifications: async (_, { page = 1, limit = 20 }, { user }) => {
      requireAuth(user, "Not authenticated");

      const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), MAX_LIMIT);
      const safePage = Math.max(Number(page) || 1, 1);
      const skip = (safePage - 1) * safeLimit;
      const mine = { recipientId: user.id };

      const [docs, totalCount, unreadCount] = await Promise.all([
        Notification.find(mine)
          .sort({ activityAt: -1, createdAt: -1 })
          .skip(skip)
          .limit(safeLimit),
        Notification.countDocuments(mine),
        Notification.countDocuments({ ...mine, isRead: false }),
      ]);

      return {
        notifications: await withRelations(docs),
        totalCount,
        hasNextPage: skip + docs.length < totalCount,
        hasPreviousPage: safePage > 1,
        unreadCount,
      };
    },

    getUnreadNotificationsCount: async (_, __, { user }) => {
      requireAuth(user, "Not authenticated");
      // The app asks for this on load and as it polls, which is when the
      // drafts reminder gets its (throttled) chance; see draftNudge.
      maybeNudgeAboutDrafts(user.id);
      return Notification.countDocuments({ recipientId: user.id, isRead: false });
    },

    getNotificationById: async (_, { id }, { user }) => {
      requireAuth(user, "Not authenticated");
      const [notification] = await withRelations([await loadOwned(user, id)]);
      return notification;
    },

    myNotificationSettings: async (_, __, { user }) => {
      requireAuth(user, "Not authenticated");
      const fresh = await User.findById(user.id, "notificationSettings");
      return settingsOf(fresh || user);
    },

    pushPublicKey: () => push.publicKey(),
  },

  Mutation: {
    markNotificationRead: async (_, { input }, { user }) => {
      requireAuth(user, "Not authenticated");
      const notification = await loadOwned(user, input.notificationId);
      if (!notification.isRead) {
        notification.isRead = true;
        notification.readAt = new Date();
        await notification.save();
      }
      return notification;
    },

    markAllNotificationsRead: async (_, __, { user }) => {
      requireAuth(user, "Not authenticated");
      const result = await Notification.updateMany(
        { recipientId: user.id, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
      );
      return { success: true, updatedCount: result.modifiedCount };
    },

    deleteNotification: async (_, { input }, { user }) => {
      requireAuth(user, "Not authenticated");
      const notification = await loadOwned(user, input.notificationId);
      await Notification.deleteOne({ _id: notification._id });
      return { success: true, deletedId: String(notification._id) };
    },

    updateNotificationSettings: async (_, { input }, { user }) => {
      requireAuth(user, "Not authenticated");
      const $set = {};
      for (const key of SETTING_KEYS) {
        if (typeof input[key] === "boolean") {
          $set[`notificationSettings.${key}`] = input[key];
        }
      }
      const updated = Object.keys($set).length
        ? await User.findByIdAndUpdate(user.id, { $set }, { new: true, select: "notificationSettings" })
        : await User.findById(user.id, "notificationSettings");
      return settingsOf(updated);
    },

    savePushSubscription: async (_, { subscription }, { user }) => {
      requireAuth(user, "Not authenticated");
      const { endpoint, keys } = subscription;
      if (!push.isAllowedEndpoint(endpoint)) {
        throw new UserInputError("That push address isn't supported");
      }
      if (!keys?.p256dh || !keys?.auth || keys.p256dh.length > 200 || keys.auth.length > 100) {
        throw new UserInputError("That push subscription is incomplete");
      }

      // Replace any earlier copy of this browser, newest first, capped.
      const current = await User.findById(user.id).select("+pushSubscriptions");
      const others = (current?.pushSubscriptions || []).filter((s) => s.endpoint !== endpoint);
      const next = [{ endpoint, keys, createdAt: new Date() }, ...others].slice(
        0,
        MAX_PUSH_SUBSCRIPTIONS
      );
      await User.updateOne({ _id: user.id }, { $set: { pushSubscriptions: next } });
      return true;
    },

    removePushSubscription: async (_, { endpoint }, { user }) => {
      requireAuth(user, "Not authenticated");
      await User.updateOne(
        { _id: user.id },
        { $pull: { pushSubscriptions: { endpoint } } }
      );
      return true;
    },
  },

  Notification: {
    // Dates as ISO strings. Left to the String scalar, a Date serialises as
    // its epoch milliseconds ("1733900000000"), which the app can't parse,
    // so every notification read "Recently".
    createdAt: (parent) => new Date(parent.createdAt || Date.now()).toISOString(),
    updatedAt: (parent) => new Date(parent.updatedAt || Date.now()).toISOString(),
    activityAt: (parent) =>
      parent.activityAt ? new Date(parent.activityAt).toISOString() : null,
    count: (parent) => parent.count || 1,
    sender: async (parent) => {
      if ("sender" in parent) return parent.sender;
      if (!parent.senderId) return null;
      return User.findById(parent.senderId).select("username avatar");
    },
    discussion: async (parent) => {
      if ("discussion" in parent) return parent.discussion;
      if (!parent.discussionId) return null;
      return Discussion.findById(parent.discussionId).select("title");
    },
    post: async (parent) => {
      if ("post" in parent) return parent.post;
      if (!parent.postId || !parent.discussionId) return null;
      const discussion = await Discussion.findById(parent.discussionId).select("posts");
      return discussion?.posts.id(parent.postId) || null;
    },
  },
};

module.exports = notificationResolvers;
