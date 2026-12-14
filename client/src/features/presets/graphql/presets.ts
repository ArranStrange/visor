import { gql } from "@apollo/client";
import type {
  ColorGradingSettings,
  ContentSort,
  ImageInput,
  PresetDetail,
  PresetDetailSettings,
  PresetFilterInput,
  PresetSettings,
  PresetSummary,
  ToneCurve,
} from "@/types/graphql";

export interface ListPresetsQueryData {
  listPresets: {
    presets: Array<PresetSummary & Record<string, unknown>>;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    currentPage: number;
    totalPages: number;
  };
}

export interface ListPresetsQueryVariables {
  page?: number;
  limit?: number;
  where?: PresetFilterInput;
  /** Free-text search, matched server-side over title, description, notes and tag names. */
  search?: string;
  /** Ordering. Optional: the server defaults to NEWEST when absent. */
  sort?: ContentSort;
}

export interface GetPresetQueryData {
  getPreset: PresetDetail | null;
}

export interface GetPresetQueryVariables {
  slug: string;
  /** The token from a draft's preview link. */
  preview?: string | null;
}

export interface SearchPresetsQueryData {
  listPresets: {
    presets: PresetSummary[];
    totalCount: number;
    hasNextPage: boolean;
    currentPage: number;
    totalPages: number;
  };
}

export interface SearchPresetsQueryVariables {
  query: string;
  page: number;
  limit: number;
}

export interface DeletePresetMutationData {
  deletePreset: boolean;
}

export interface DeletePresetMutationVariables {
  id: string;
}

export interface UpdatePresetInput {
  /** false keeps it a draft only you see; true publishes it. */
  isPublic?: boolean;
  title?: string;
  description?: string;
  notes?: string;
  settings?: Partial<PresetDetailSettings>;
  toneCurve?: ToneCurve;
  xmpUrl?: string | null;
}

export type UpdatePresetResult = Pick<
  PresetDetail,
  "id" | "title" | "slug" | "creator" | "tags"
> &
  Pick<
    Partial<PresetDetail>,
    | "description"
    | "notes"
    | "settings"
    | "toneCurve"
    | "xmpUrl"
    | "likes"
    | "downloads"
    | "createdAt"
  > & { updatedAt?: string };

export interface UpdatePresetMutationData {
  updatePreset: UpdatePresetResult | null;
}

export interface UpdatePresetMutationVariables {
  id: string;
  input: UpdatePresetInput;
}

export interface UploadPresetMutationData {
  uploadPreset: Pick<PresetSummary, "id" | "title" | "slug"> | null;
}

export interface UploadPresetMutationVariables {
  title: string;
  description?: string;
  settings: PresetSettings;
  toneCurve?: ToneCurve;
  colorGrading?: ColorGradingSettings;
  notes?: string;
  tags: string[];
  beforeImage?: ImageInput;
  afterImage?: ImageInput;
  sampleImages?: ImageInput[];
  xmpUrl?: string | null;
  /** false saves a draft only you can see. */
  isPublic?: boolean;
}

export const GET_ALL_PRESETS = gql`
  query ListPresets(
    $page: Int
    $limit: Int
    $where: PresetFilterInput
    $search: String
    $sort: ContentSort
  ) {
    listPresets(
      page: $page
      limit: $limit
      where: $where
      search: $search
      sort: $sort
    ) {
      presets {
        id
        title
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
        thumbnail
        afterImage {
          url
        }
        beforeImage {
          url
        }
        featured
      }
      totalCount
      hasNextPage
      hasPreviousPage
      currentPage
      totalPages
    }
  }
`;

export const GET_PRESET_BY_SLUG = gql`
  query GetPreset($slug: String!, $preview: String) {
    getPreset(slug: $slug, preview: $preview) {
      id
      title
      slug
      isPublic
      previewToken
      description
      xmpUrl
      settings {
        exposure
        contrast
        highlights
        shadows
        whites
        blacks
        clarity
        vibrance
        saturation
        temp
        tint
        dehaze
        texture
        grain {
          amount
          size
          roughness
        }
        sharpening
        sharpenRadius
        sharpenDetail
        sharpenEdgeMasking
        luminanceSmoothing
        luminanceDetail
        luminanceContrast
        noiseReduction {
          luminance
          color
          detail
          colorSmoothness
        }
        colorAdjustments {
          red {
            hue
            saturation
            luminance
          }
          orange {
            hue
            saturation
            luminance
          }
          yellow {
            hue
            saturation
            luminance
          }
          green {
            hue
            saturation
            luminance
          }
          aqua {
            hue
            saturation
            luminance
          }
          blue {
            hue
            saturation
            luminance
          }
          purple {
            hue
            saturation
            luminance
          }
          magenta {
            hue
            saturation
            luminance
          }
        }
      }
      toneCurve {
        rgb {
          x
          y
        }
        red {
          x
          y
        }
        green {
          x
          y
        }
        blue {
          x
          y
        }
      }
      notes
      creator {
        id
        username
        avatar
        instagram
      }
      tags {
        id
        name
        displayName
      }
      beforeImage {
        id
        url
        publicId
      }
      thumbnail
      afterImage {
        id
        url
        publicId
      }
      sampleImages {
        id
        url
        caption
        isFeaturedPhoto
      }
      featured
      likes {
        id
      }
      downloads
      createdAt
    }
  }
`;

// Was `where: { title: $query }` — an exact, case-sensitive title match, so
// "portra" found nothing unless a preset was called exactly that. Every
// consumer (SearchView, RecommendedPresetsManager, ItemAutocomplete) now gets
// the same substring search over title, description, notes and tag names.
export const SEARCH_PRESETS = gql`
  query SearchPresets($query: String!, $page: Int!, $limit: Int!) {
    listPresets(search: $query, page: $page, limit: $limit) {
      presets {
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
      totalCount
      hasNextPage
      currentPage
      totalPages
    }
  }
`;

/**
 * Records a download. Fire-and-forget: the XMP is compiled and saved entirely
 * in the browser, so this is telemetry for the MOST_DOWNLOADED and POPULAR
 * sorts, not part of getting the file. A failure must never block the save.
 */
export const DOWNLOAD_PRESET = gql`
  mutation DownloadPreset($presetId: ID!) {
    downloadPreset(presetId: $presetId)
  }
`;

export const DELETE_PRESET = gql`
  mutation DeletePreset($id: ID!) {
    deletePreset(id: $id)
  }
`;

export const UPDATE_PRESET = gql`
  mutation UpdatePreset($id: ID!, $input: UpdatePresetInput!) {
    updatePreset(id: $id, input: $input) {
      id
      title
      slug
      description
      notes
      settings {
        exposure
        contrast
        highlights
        shadows
        whites
        blacks
        temp
        tint
        vibrance
        saturation
        clarity
        dehaze
        grain {
          amount
          size
          roughness
        }
        vignette {
          amount
        }
        colorAdjustments {
          red {
            hue
            saturation
            luminance
          }
          orange {
            saturation
            luminance
          }
          yellow {
            hue
            saturation
            luminance
          }
          green {
            hue
            saturation
          }
          blue {
            hue
            saturation
          }
        }
        splitToning {
          shadowHue
          shadowSaturation
          highlightHue
          highlightSaturation
          balance
        }
        sharpening
        noiseReduction {
          luminance
          detail
          color
        }
      }
      toneCurve {
        rgb {
          x
          y
        }
        red {
          x
          y
        }
        green {
          x
          y
        }
        blue {
          x
          y
        }
      }
      tags {
        id
        name
        displayName
      }
      creator {
        id
        username
        avatar
        instagram
      }
      xmpUrl
      likes {
        id
      }
      downloads
      createdAt
      updatedAt
    }
  }
`;

export const UPLOAD_PRESET = gql`
  mutation UploadPreset(
    $title: String!
    $description: String
    $settings: PresetSettingsInput!
    $toneCurve: ToneCurveInput
    $colorGrading: ColorGradingInput
    $notes: String
    $tags: [String!]!
    $beforeImage: ImageInput
    $afterImage: ImageInput
    $sampleImages: [ImageInput!]
    $xmpUrl: String
    $isPublic: Boolean
  ) {
    uploadPreset(
      title: $title
      description: $description
      settings: $settings
      toneCurve: $toneCurve
      colorGrading: $colorGrading
      notes: $notes
      tags: $tags
      beforeImage: $beforeImage
      afterImage: $afterImage
      sampleImages: $sampleImages
      xmpUrl: $xmpUrl
      isPublic: $isPublic
    ) {
      id
      title
      slug
    }
  }
`;

export const ADD_PHOTO_TO_PRESET = gql`
  mutation AddPhotoToPreset(
    $presetId: ID!
    $imageUrl: String!
    $caption: String
  ) {
    addPhotoToPreset(
      presetId: $presetId
      imageUrl: $imageUrl
      caption: $caption
    ) {
      id
      url
      caption
    }
  }
`;

export const MAKE_PRESET_FEATURED = gql`
  mutation MakePresetFeatured($presetId: ID!) {
    makePresetFeatured(presetId: $presetId) {
      id
      title
      featured
    }
  }
`;

export const REMOVE_PRESET_FEATURED = gql`
  mutation RemovePresetFeatured($presetId: ID!) {
    removePresetFeatured(presetId: $presetId) {
      id
      title
      featured
    }
  }
`;

export const SET_PRESET_PREVIEW_LINK = gql`
  mutation SetPresetPreviewLink($id: ID!, $enabled: Boolean!) {
    setPresetPreviewLink(id: $id, enabled: $enabled) {
      id
      previewToken
    }
  }
`;
