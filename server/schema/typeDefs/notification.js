const { gql } = require("apollo-server-express");

const notificationTypeDefs = gql`
  enum NotificationType {
    DISCUSSION_REPLY
    DISCUSSION_OWNER_REPLY
    MENTION
    FOLLOW
    LIKE
    SAVE
    ADMIN_ACTION
    REPORT_UPDATE
    INFO
    DRAFTS
  }

  type LinkedItem {
    type: String!
    id: ID!
    title: String!
    slug: String
  }

  type Notification {
    id: ID!
    type: NotificationType!
    title: String!
    message: String!
    isRead: Boolean!
    createdAt: String!
    updatedAt: String!
    "When it last changed; grouped notifications move up when new activity joins them."
    activityAt: String
    recipientId: ID!
    senderId: ID
    discussionId: ID
    postId: ID
    linkedItem: LinkedItem
    "In-app path to open when tapped."
    link: String
    "How many events are folded into this one (1 unless grouped)."
    count: Int!
    sender: User
    discussion: Discussion
    post: DiscussionPost
  }

  type NotificationConnection {
    notifications: [Notification!]!
    totalCount: Int!
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    unreadCount: Int!
  }

  type NotificationSettings {
    replies: Boolean!
    mentions: Boolean!
    likes: Boolean!
    saves: Boolean!
    "Reminders about drafts that are still waiting for a photo."
    drafts: Boolean!
    push: Boolean!
  }

  input NotificationSettingsInput {
    replies: Boolean
    mentions: Boolean
    likes: Boolean
    saves: Boolean
    drafts: Boolean
    push: Boolean
  }

  input PushSubscriptionKeysInput {
    p256dh: String!
    auth: String!
  }

  input PushSubscriptionInput {
    endpoint: String!
    keys: PushSubscriptionKeysInput!
  }

  input MarkNotificationReadInput {
    notificationId: ID!
  }

  input MarkAllNotificationsReadInput {
    userId: ID!
  }

  input DeleteNotificationInput {
    notificationId: ID!
  }

  extend type Query {
    "userId is ignored: you only ever see your own notifications."
    getNotifications(
      userId: ID!
      page: Int
      limit: Int
    ): NotificationConnection!
    getUnreadNotificationsCount(userId: ID!): Int!
    getNotificationById(id: ID!): Notification
    myNotificationSettings: NotificationSettings!
    "Public key for web push, or null when push isn't set up on the server."
    pushPublicKey: String
  }

  extend type Mutation {
    markNotificationRead(input: MarkNotificationReadInput!): Notification!
    markAllNotificationsRead(
      input: MarkAllNotificationsReadInput!
    ): MarkAllNotificationsReadResponse!
    deleteNotification(
      input: DeleteNotificationInput!
    ): DeleteNotificationResponse!
    updateNotificationSettings(
      input: NotificationSettingsInput!
    ): NotificationSettings!
    "Remember this browser for push notifications."
    savePushSubscription(subscription: PushSubscriptionInput!): Boolean!
    removePushSubscription(endpoint: String!): Boolean!
  }

  type MarkAllNotificationsReadResponse {
    success: Boolean!
    updatedCount: Int!
  }

  type DeleteNotificationResponse {
    success: Boolean!
    deletedId: ID!
  }
`;

module.exports = notificationTypeDefs;
