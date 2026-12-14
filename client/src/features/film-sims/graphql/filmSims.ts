import { gql } from "@apollo/client";
import type {
  ContentSort,
  FilmSimFilterInput,
  FilmSimSummary,
  ImageSummary,
  PresetSummary,
  TagSummary,
  UserSummary,
} from "@/types/graphql";
import type { FilmSimSettings, SampleImageInput } from "@/features/film-sims/types/filmSim";

export interface ListFilmSimsQueryData {
  listFilmSims: {
    filmSims: Array<FilmSimSummary & Record<string, unknown>>;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    currentPage: number;
    totalPages: number;
  };
}

export interface ListFilmSimsQueryVariables {
  page?: number;
  limit?: number;
  where?: FilmSimFilterInput;
  /** Free-text search, matched server-side over name, description, notes and tag names. */
  search?: string;
  /** Ordering. Optional: the server defaults to NEWEST when absent. */
  sort?: ContentSort;
}

export type FilmSimResponseSettings = Partial<FilmSimSettings>;

export interface FilmSimDetailResult extends FilmSimSummary {
  type?: string;
  /** false: a draft only its creator sees. Older recipes leave it null. */
  isPublic?: boolean | null;
  /** The draft's preview link token; only ever sent to its creator. */
  previewToken?: string | null;
  compatibleSensors?: string[];
  notes?: string;
  settings?: FilmSimResponseSettings;
  tags?: Array<TagSummary & { id: string }>;
  sampleImages?: Array<ImageSummary & { id: string }>;
  comments?: Array<{
    id: string;
    content: string;
    createdAt: string;
    author: UserSummary;
  }>;
  recommendedPresets?: PresetSummary[];
}

export interface GetFilmSimQueryData {
  getFilmSim: FilmSimDetailResult | null;
}

export interface GetFilmSimQueryVariables {
  slug: string;
  /** The token from a draft's preview link. */
  preview?: string | null;
}

export interface UpdateFilmSimInput {
  name?: string;
  description?: string;
  notes?: string;
  compatibleSensors?: string[];
  settings?: Partial<FilmSimSettings>;
}

export interface UpdateFilmSimResult extends Pick<
  FilmSimSummary,
  "id" | "name" | "slug"
> {
  description?: string;
  type?: string;
  settings?: FilmSimResponseSettings;
  compatibleSensors?: string[];
  notes?: string;
  updatedAt?: string;
}

export interface UpdateFilmSimMutationData {
  updateFilmSim: UpdateFilmSimResult | null;
}

export interface UpdateFilmSimMutationVariables {
  id: string;
  input: UpdateFilmSimInput;
}

export interface UploadFilmSimMutationData {
  uploadFilmSim: Pick<FilmSimSummary, "id" | "name" | "slug"> | null;
}

export interface UploadFilmSimMutationVariables {
  name: string;
  description?: string;
  settings: FilmSimSettings;
  notes?: string;
  tags: string[];
  sampleImages?: SampleImageInput[];
  compatibleSensors?: string[];
  /** false saves a draft only you can see. */
  isPublic?: boolean;
}

export const GET_ALL_FILMSIMS = gql`
  query ListFilmSims(
    $page: Int
    $limit: Int
    $where: FilmSimFilterInput
    $search: String
    $sort: ContentSort
  ) {
    listFilmSims(
      page: $page
      limit: $limit
      where: $where
      search: $search
      sort: $sort
    ) {
      filmSims {
        id
        name
        slug
        tags {
          id
          displayName
        }
        creator {
          id
          username
          avatar
        }
        sampleImages {
          url
        }
        featured
        # The compatibility verdict is computed client-side; these are the
        # only settings whose availability varies by sensor generation.
        compatibleSensors
        settings {
          filmSimulation
          clarity
          grainEffect
          colorChromeEffect
          colorChromeFxBlue
          # Printed on the card when it has no sample photo.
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
      }
      totalCount
      hasNextPage
      hasPreviousPage
      currentPage
      totalPages
    }
  }
`;

export const GET_FILMSIM_BY_SLUG = gql`
  query GetFilmSim($slug: String!, $preview: String) {
    getFilmSim(slug: $slug, preview: $preview) {
      id
      name
      slug
      description
      type
      compatibleSensors
      notes
      creator {
        id
        username
        avatar
        instagram
      }
      settings {
        dynamicRange
        highlight
        shadow
        color: colour
        sharpness
        noiseReduction
        grainEffect
        clarity
        whiteBalance
        wbShift {
          r
          b
        }
        filmSimulation
        colorChromeEffect
        colorChromeFxBlue
      }
      tags {
        id
        name
        displayName
      }
      sampleImages {
        id
        url
        caption
        isFeaturedPhoto
      }
      featured
      isPublic
      previewToken
      comments {
        id
        content
        createdAt
        author {
          id
          username
          avatar
        }
      }
      recommendedPresets {
        id
        title
        slug
        description
        thumbnail
        afterImage {
          url
        }
        creator {
          id
          username
          avatar
        }
        tags {
          id
          displayName
        }
      }
    }
  }
`;

export const DELETE_FILMSIM = gql`
  mutation DeleteFilmSim($id: ID!) {
    deleteFilmSim(id: $id)
  }
`;

export const UPDATE_FILMSIM = gql`
  mutation UpdateFilmSim($id: ID!, $input: JSON!) {
    updateFilmSim(id: $id, input: $input) {
      id
      name
      slug
      description
      type
      settings {
        dynamicRange
        highlight
        shadow
        color: colour
        sharpness
        noiseReduction
        grainEffect
        clarity
        whiteBalance
        wbShift {
          r
          b
        }
        filmSimulation
        colorChromeEffect
        colorChromeFxBlue
      }
      compatibleSensors
      notes
      updatedAt
    }
  }
`;

export const UPLOAD_FILM_SIM = gql`
  mutation UploadFilmSim(
    $name: String!
    $description: String
    $settings: FilmSimSettingsInput!
    $notes: String
    $tags: [String!]!
    $sampleImages: [SampleImageInput!]
    $compatibleSensors: [String!]
    $isPublic: Boolean
  ) {
    uploadFilmSim(
      name: $name
      description: $description
      settings: $settings
      notes: $notes
      tags: $tags
      sampleImages: $sampleImages
      compatibleSensors: $compatibleSensors
      isPublic: $isPublic
    ) {
      id
      name
      slug
    }
  }
`;

export const MAKE_FILMSIM_FEATURED = gql`
  mutation MakeFilmSimFeatured($filmSimId: ID!) {
    makeFilmSimFeatured(filmSimId: $filmSimId) {
      id
      name
      featured
    }
  }
`;

export const REMOVE_FILMSIM_FEATURED = gql`
  mutation RemoveFilmSimFeatured($filmSimId: ID!) {
    removeFilmSimFeatured(filmSimId: $filmSimId) {
      id
      name
      featured
    }
  }
`;

export const ADD_RECOMMENDED_PRESET = gql`
  mutation AddRecommendedPreset($filmSimId: ID!, $presetId: ID!) {
    addRecommendedPreset(filmSimId: $filmSimId, presetId: $presetId) {
      id
      name
      slug
      description
      recommendedPresets {
        id
        title
        slug
        description
        thumbnail
        afterImage {
          url
        }
        creator {
          id
          username
          avatar
        }
        tags {
          id
          displayName
        }
      }
    }
  }
`;

export const REMOVE_RECOMMENDED_PRESET = gql`
  mutation RemoveRecommendedPreset($filmSimId: ID!, $presetId: ID!) {
    removeRecommendedPreset(filmSimId: $filmSimId, presetId: $presetId) {
      id
      name
      slug
      description
      recommendedPresets {
        id
        title
        slug
        description
        thumbnail
        afterImage {
          url
        }
        creator {
          id
          username
          avatar
        }
        tags {
          id
          displayName
        }
      }
    }
  }
`;

export const SET_FILMSIM_PREVIEW_LINK = gql`
  mutation SetFilmSimPreviewLink($id: ID!, $enabled: Boolean!) {
    setFilmSimPreviewLink(id: $id, enabled: $enabled) {
      id
      previewToken
    }
  }
`;
