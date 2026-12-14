const mongoose = require("mongoose");
const { Schema } = mongoose;

const linkedItemSchema = new Schema({
  type: {
    type: String,
    required: true,
  },
  id: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  slug: String,
});

const NOTIFICATION_TYPES = [
  "DISCUSSION_REPLY",
  "DISCUSSION_OWNER_REPLY",
  "MENTION",
  "FOLLOW",
  "LIKE",
  "SAVE",
  "ADMIN_ACTION",
  "REPORT_UPDATE",
  "INFO",
  // A reminder that drafts are waiting for a photo (utils/draftNudge).
  "DRAFTS",
];

// Read notifications are removed this long after they were read, so the
// collection doesn't grow forever. Unread ones are kept until read.
const READ_RETENTION_SECONDS = 90 * 24 * 60 * 60;

const notificationSchema = new Schema(
  {
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    // Set when the notification is read; the TTL index below deletes it
    // READ_RETENTION_SECONDS later.
    readAt: {
      type: Date,
      default: null,
    },
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // The most recent person behind it. For a grouped notification, the
    // others are in actorIds.
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    discussionId: {
      type: Schema.Types.ObjectId,
      ref: "Discussion",
    },
    // The _id of the post (a subdocument of the discussion) it is about.
    postId: {
      type: Schema.Types.ObjectId,
    },
    linkedItem: linkedItemSchema,
    // In-app path to open when the notification is tapped.
    link: {
      type: String,
      default: null,
    },
    // Repeated activity on the same thing collapses into one unread
    // notification with the same groupKey ("3 new replies in …").
    groupKey: {
      type: String,
      default: null,
    },
    count: {
      type: Number,
      default: 1,
    },
    // Most recent people first, capped, for "mariana and 4 others".
    actorIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // The subset of actorIds that may be named in the title. Someone saving
    // to a private list is counted but stays anonymous.
    namedActorIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // When it last changed. Grouping bumps this, so the list sorts by it
    // rather than by createdAt.
    activityAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, activityAt: -1 });
notificationSchema.index({ recipientId: 1, isRead: 1 });
notificationSchema.index({ recipientId: 1, groupKey: 1, isRead: 1 });
notificationSchema.index({ discussionId: 1 });
notificationSchema.index({ postId: 1 });
notificationSchema.index({ "linkedItem.id": 1 });
notificationSchema.index(
  { readAt: 1 },
  { expireAfterSeconds: READ_RETENTION_SECONDS }
);

const Notification = mongoose.model("Notification", notificationSchema);
Notification.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
Notification.READ_RETENTION_SECONDS = READ_RETENTION_SECONDS;

module.exports = Notification;
