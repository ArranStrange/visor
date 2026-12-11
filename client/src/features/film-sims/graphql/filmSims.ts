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
  /** False while the film sim is a draft, visible only to its creator and admins. */
  isPublic?: boolean;
}

export interface GetFilmSimQueryData {
  getFilmSim: FilmSimDetailResult | null;
}

export interface GetFilmSimQueryVariables {
  slug: string;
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
  uploadFilmSim:
    | (Pick<FilmSimSummary, "id" | "name" | "slug"> & { isPublic: boolean })
    | null;
}

export interface UploadFilmSimMutationVariables {
  name: string;
  description?: string;
  settings: FilmSimSettings;
  notes?: string;
  tags: string[];
  sampleImages?: SampleImageInput[];
  compatibleSensors?: string[];
  /** Save as a draft. An upload without sample images is always a draft. */
  draft?: boolean;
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
  query GetFilmSim($slug: String!) {
    getFilmSim(slug: $slug) {
      id
      name
      slug
      isPublic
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
    $draft: Boolean
  ) {
    uploadFilmSim(
      name: $name
      description: $description
      settings: $settings
      notes: $notes
      tags: $tags
      sampleImages: $sampleImages
      compatibleSensors: $compatibleSensors
      draft: $draft
    ) {
      id
      name
      slug
      isPublic
    }
  }
`;

const FILM_SIM_VISIBILITY_FIELDS = `
  id
  slug
  isPublic
`;

export const PUBLISH_FILM_SIM = gql`
  mutation PublishFilmSim($id: ID!) {
    publishFilmSim(id: $id) {
      ${FILM_SIM_VISIBILITY_FIELDS}
    }
  }
`;

export const UNPUBLISH_FILM_SIM = gql`
  mutation UnpublishFilmSim($id: ID!) {
    unpublishFilmSim(id: $id) {
      ${FILM_SIM_VISIBILITY_FIELDS}
    }
  }
`;

export interface SetFilmSimPublishedMutationData {
  publishFilmSim?: { id: string; slug: string; isPublic: boolean };
  unpublishFilmSim?: { id: string; slug: string; isPublic: boolean };
}

export interface MyFilmSimDraft {
  id: string;
  name: string;
  slug: string;
  sampleImages?: Array<{ id: string; url: string }>;
}

export interface MyFilmSimDraftsQueryData {
  myFilmSimDrafts: MyFilmSimDraft[];
}

/** The caller's drafts: hidden from everyone else, still packable into loadouts. */
export const MY_FILM_SIM_DRAFTS = gql`
  query MyFilmSimDrafts {
    myFilmSimDrafts {
      id
      name
      slug
      sampleImages {
        id
        url
      }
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
