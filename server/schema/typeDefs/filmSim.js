const { gql } = require("apollo-server-express");

const typeDefs = gql`
  type FilmSimSettings {
    dynamicRange: Int
    # Float: Fuji bodies from the X-T4 generation take half-step tone values.
    highlight: Float
    shadow: Float
    colour: Int
    sharpness: Int
    noiseReduction: Int
    grainEffect: String
    clarity: Int
    whiteBalance: String
    wbShift: WhiteBalanceShift
    filmSimulation: String
    colorChromeEffect: String
    colorChromeFxBlue: String
  }

  type WhiteBalanceShift {
    r: Int
    b: Int
  }

  type FilmSim {
    id: ID!
    name: String!
    slug: String!
    description: String
    type: String
    settings: FilmSimSettings
    tags: [Tag]
    sampleImages: [Image]
    thumbnail: String
    creator: User
    recommendedPresets: [Preset]
    compatibleSensors: [String]
    compatibleCameras: [String] @deprecated(reason: "Use compatibleSensors")
    notes: String
    comments: [Comment]
    likes: [User]
    """
    Denormalised count of \`likes\`. Not \`likes.length\`: film sims that
    predate the likes-model fix carry their historical count here with an empty
    \`likes\` array, because a count cannot be turned back into a user list.
    """
    likeCount: Int
    """Times the recipe has been opened for download."""
    downloads: Int
    featured: Boolean
    """
    False for a draft: only its creator sees it (in their lists and loadouts)
    until they publish it. Older recipes have no value and count as public.
    """
    isPublic: Boolean
    """
    The token of this draft's private preview link, or null when it has
    none. Only ever sent to its creator.
    """
    previewToken: String
    createdAt: String
    updatedAt: String
  }

  input FilmSimSettingsInput {
    dynamicRange: Int
    filmSimulation: String!
    whiteBalance: String!
    wbShift: WhiteBalanceShiftInput!
    color: Int!
    sharpness: Int!
    highlight: Float!
    shadow: Float!
    noiseReduction: Int!
    grainEffect: String!
    clarity: Int!
    colorChromeEffect: String!
    colorChromeFxBlue: String!
  }

  input WhiteBalanceShiftInput {
    r: Int!
    b: Int!
  }

  input CreateFilmSimInput {
    name: String!
    slug: String!
    description: String
    type: String
    settings: FilmSimSettingsInput
    tagIds: [ID!]
    sampleImageIds: [ID!]
    notes: String
    recommendedPresetIds: [ID!]
    compatibleSensors: [String!]
    compatibleCameras: [String!]
  }

  type PaginatedFilmSims {
    filmSims: [FilmSim!]!
    totalCount: Int!
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    currentPage: Int!
    totalPages: Int!
  }

  """
  Typed replacement for the untyped listFilmSims \`filter\` blob. Every field
  here is allow-listed by server/utils/contentFilters.js before it reaches
  Mongo.
  """
  input FilmSimFilterInput {
    tagId: ID
    featured: Boolean
    """Restrict to these film sims, e.g. the members of a user list."""
    ids: [ID!]
    """
    Sensor generation slug, e.g. "x-trans-iv". Matches compatibleSensors and
    falls back to the deprecated compatibleCameras field so film sims that
    predate the rename still match.
    """
    sensorKey: String
    """
    Several sensor generation slugs: film sims that suit any of them, e.g.
    for a user with more than one camera.
    """
    sensorKeys: [String!]
    """A camera body name; resolved to its sensor generation server-side."""
    cameraName: String
    """
    Exact name match. Superseded by the \`search\` argument; same one-release
    deprecation window as PresetFilterInput.title.
    """
    name: String
  }

  extend type Query {
    """\`preview\` is the token from a draft's preview link."""
    getFilmSim(slug: String!, preview: String): FilmSim
    """
    \`filter\` is deprecated in favour of \`where\` and is accepted for one
    release only, per docs/plans/c1-c3-delivery-plan.md. Both arguments are
    validated by the same allow-listing builder; \`where\` wins on conflict.
    """
    listFilmSims(
      filter: JSON
      where: FilmSimFilterInput
      """
      Free-text search over name, description, notes and tag names. Escaped
      server-side and matched case-insensitively.
      """
      search: String
      """Defaults to NEWEST."""
      sort: ContentSort
      page: Int
      limit: Int
    ): PaginatedFilmSims!
  }

  extend type Mutation {
    uploadFilmSim(
      name: String!
      description: String
      settings: FilmSimSettingsInput!
      notes: String
      tags: [String!]!
      sampleImages: [SampleImageInput!]
      compatibleSensors: [String!]
      """False saves the recipe as a draft only you can see."""
      isPublic: Boolean
    ): FilmSim!

    createFilmSim(input: CreateFilmSimInput!): FilmSim
    updateFilmSim(id: ID!, input: JSON!): FilmSim
    deleteFilmSim(id: ID!): Boolean
    """Turn a draft's private preview link on (a new token) or off."""
    setFilmSimPreviewLink(id: ID!, enabled: Boolean!): FilmSim!
    likeFilmSim(filmSimId: ID!): Boolean
    unlikeFilmSim(filmSimId: ID!): Boolean

    addComment(filmSimId: ID!, text: String!): Comment!
    updateComment(filmSimId: ID!, commentId: ID!, text: String!): Comment!
    deleteComment(filmSimId: ID!, commentId: ID!): Boolean!

    addRecommendedPreset(filmSimId: ID!, presetId: ID!): FilmSim
    removeRecommendedPreset(filmSimId: ID!, presetId: ID!): FilmSim
    makeFilmSimFeatured(filmSimId: ID!): FilmSim
    removeFilmSimFeatured(filmSimId: ID!): FilmSim
  }
`;

module.exports = typeDefs;
