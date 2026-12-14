import { gql } from "@apollo/client";
import type { NotificationSettings } from "@/features/notifications/types/notifications";

export const GET_NOTIFICATIONS = gql`
  query GetNotifications($userId: ID!, $page: Int, $limit: Int) {
    getNotifications(userId: $userId, page: $page, limit: $limit) {
      notifications {
        id
        type
        title
        message
        isRead
        createdAt
        updatedAt
        recipientId
        senderId
        discussionId
        postId
        linkedItem {
          type
          id
          title
          slug
        }
        link
        count
        activityAt
        sender {
          id
          username
          avatar
        }
        discussion {
          id
          title
        }
        post {
          id
          content
          userId
          username
          timestamp
          isEdited
          editedAt
        }
      }
      totalCount
      hasNextPage
      hasPreviousPage
      unreadCount
    }
  }
`;

export const GET_UNREAD_NOTIFICATIONS_COUNT = gql`
  query GetUnreadNotificationsCount($userId: ID!) {
    getUnreadNotificationsCount(userId: $userId)
  }
`;

export const GET_NOTIFICATION_BY_ID = gql`
  query GetNotificationById($id: ID!) {
    getNotificationById(id: $id) {
      id
      type
      title
      message
      isRead
      createdAt
      updatedAt
      recipientId
      senderId
      discussionId
      postId
      linkedItem {
        type
        id
        title
        slug
      }
      link
      count
      activityAt
      sender {
        id
        username
        avatar
      }
      discussion {
        id
        title
      }
      post {
        id
        content
        userId
        username
        timestamp
        isEdited
        editedAt
      }
    }
  }
`;

export const MARK_NOTIFICATION_READ = gql`
  mutation MarkNotificationRead($input: MarkNotificationReadInput!) {
    markNotificationRead(input: $input) {
      id
      isRead
      updatedAt
    }
  }
`;

export const MARK_ALL_NOTIFICATIONS_READ = gql`
  mutation MarkAllNotificationsRead($input: MarkAllNotificationsReadInput!) {
    markAllNotificationsRead(input: $input) {
      success
      updatedCount
    }
  }
`;

export const DELETE_NOTIFICATION = gql`
  mutation DeleteNotification($input: DeleteNotificationInput!) {
    deleteNotification(input: $input) {
      success
      deletedId
    }
  }
`;

const SETTINGS_FIELDS = `
  replies
  mentions
  likes
  saves
  drafts
  push
`;

export interface NotificationSettingsQueryData {
  myNotificationSettings: NotificationSettings;
  pushPublicKey: string | null;
}

export const GET_NOTIFICATION_SETTINGS = gql`
  query GetNotificationSettings {
    myNotificationSettings {
      ${SETTINGS_FIELDS}
    }
    pushPublicKey
  }
`;

export interface UpdateNotificationSettingsData {
  updateNotificationSettings: NotificationSettings;
}

export interface UpdateNotificationSettingsVariables {
  input: Partial<NotificationSettings>;
}

export const UPDATE_NOTIFICATION_SETTINGS = gql`
  mutation UpdateNotificationSettings($input: NotificationSettingsInput!) {
    updateNotificationSettings(input: $input) {
      ${SETTINGS_FIELDS}
    }
  }
`;

export interface SavePushSubscriptionVariables {
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
}

export const SAVE_PUSH_SUBSCRIPTION = gql`
  mutation SavePushSubscription($subscription: PushSubscriptionInput!) {
    savePushSubscription(subscription: $subscription)
  }
`;

export const REMOVE_PUSH_SUBSCRIPTION = gql`
  mutation RemovePushSubscription($endpoint: String!) {
    removePushSubscription(endpoint: $endpoint)
  }
`;
