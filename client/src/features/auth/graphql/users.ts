import { gql } from "@apollo/client";
import type { FilmSimSummary, PresetSummary } from "@/types/graphql";

export interface UserUploadPreset extends PresetSummary {
  /** false: a draft. Only its creator is ever sent one. */
  isPublic?: boolean | null;
  likes?: Array<{ id: string }>;
  downloads?: number;
  createdAt?: string;
}

export interface UserUploadFilmSim extends FilmSimSummary {
  /** false: a draft. Only its creator is ever sent one. */
  isPublic?: boolean | null;
  likes?: Array<{ id: string }>;
  createdAt?: string;
}

export interface UserUploadsProfile {
  id: string;
  username: string;
  avatar?: string;
  /** The profile banner the user chose; empty means their most-liked photo. */
  bannerImage?: string | null;
  bio?: string;
  instagram?: string;
  cameras?: string[];
  /** Canonical catalogue name of the body the app personalises for. */
  primaryCamera?: string | null;
  /** Every body the user shoots, as catalogue names, primary first. */
  myCameras?: string[] | null;
  presets?: UserUploadPreset[];
  filmSims?: UserUploadFilmSim[];
}

export interface GetUserUploadsQueryData {
  getUser: UserUploadsProfile | null;
}

export interface GetUserUploadsQueryVariables {
  userId: string;
}

export const LOGIN_USER = gql`
  mutation LoginUser($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        username
        email
        avatar
        isAdmin
      }
    }
  }
`;

export const REGISTER_USER = gql`
  mutation RegisterUser(
    $username: String!
    $email: String!
    $password: String!
    $honeypot: String
  ) {
    register(
      username: $username
      email: $email
      password: $password
      honeypot: $honeypot
    ) {
      success
      message
      requiresVerification
      user {
        id
        username
        email
        avatar
        emailVerified
      }
    }
  }
`;

export const VERIFY_EMAIL = gql`
  mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token) {
      success
      message
      user {
        id
        username
        email
        avatar
        emailVerified
      }
    }
  }
`;

export const RESEND_VERIFICATION_EMAIL = gql`
  mutation ResendVerificationEmail($email: String!) {
    resendVerificationEmail(email: $email) {
      success
      message
    }
  }
`;

// GraphQL query to get user profile
export const GET_USER_PROFILE = gql`
  query GetUserProfile {
    getCurrentUser {
      id
      username
      email
      avatar
      bannerImage
      bio
      instagram
      cameras
      primaryCamera
      myCameras
    }
  }
`;

// GraphQL mutation to update user profile
export const UPDATE_USER_PROFILE = gql`
  mutation UpdateUserProfile($input: JSON!) {
    updateProfile(input: $input) {
      id
      username
      email
      avatar
      bannerImage
      bio
      instagram
      cameras
      primaryCamera
      myCameras
    }
  }
`;

// GraphQL mutation to upload avatar
export const UPLOAD_AVATAR = gql`
  mutation UploadAvatar($file: Upload!) {
    uploadAvatar(file: $file)
  }
`;

export const GET_USER_UPLOADS = gql`
  query GetUserUploads($userId: ID!) {
    getUser(id: $userId) {
      id
      username
      avatar
      bannerImage
      bio
      instagram
      cameras
      presets {
        id
        title
        slug
        isPublic
        # creator tells the card it's yours (a draft with no photo asks
        # you for one).
        creator {
          id
          username
          avatar
        }
        description
        tags {
          id
          name
          displayName
        }
        thumbnail
        afterImage {
          url
        }
        beforeImage {
          url
        }
        likes {
          id
        }
        downloads
        createdAt
      }
      filmSims {
        id
        name
        slug
        isPublic
        description
        tags {
          id
          name
          displayName
        }
        sampleImages {
          url
          caption
        }
        # creator tells the card it's yours; settings cover a card with no
        # photo and feed the compatibility verdict.
        creator {
          id
          username
          avatar
        }
        compatibleSensors
        settings {
          filmSimulation
          clarity
          grainEffect
          colorChromeEffect
          colorChromeFxBlue
          dynamicRange
          whiteBalance
          highlight
          shadow
          color: colour
          sharpness
          noiseReduction
          wbShift {
            r
            b
          }
        }
        likes {
          id
        }
        createdAt
      }
    }
  }
`;

export const REQUEST_PASSWORD_RESET = gql`
  mutation RequestPasswordReset($email: String!) {
    requestPasswordReset(email: $email) {
      success
      message
    }
  }
`;

export const RESET_PASSWORD = gql`
  mutation ResetPassword(
    $token: String!
    $email: String!
    $newPassword: String!
  ) {
    resetPassword(token: $token, email: $email, newPassword: $newPassword) {
      success
      message
    }
  }
`;

export const CHANGE_PASSWORD = gql`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(
      currentPassword: $currentPassword
      newPassword: $newPassword
    ) {
      success
      message
    }
  }
`;

export const CHANGE_EMAIL = gql`
  mutation ChangeEmail($currentPassword: String!, $newEmail: String!) {
    changeEmail(currentPassword: $currentPassword, newEmail: $newEmail) {
      success
      message
    }
  }
`;

export const DELETE_ACCOUNT = gql`
  mutation DeleteAccount($currentPassword: String!) {
    deleteAccount(currentPassword: $currentPassword) {
      success
      message
    }
  }
`;
