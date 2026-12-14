const { gql } = require("apollo-server-express");

const typeDefs = gql`
  type PresetSettings {
    exposure: Float
    contrast: Float
    highlights: Float
    shadows: Float
    whites: Float
    blacks: Float
    temp: Float
    tint: Float
    vibrance: Float
    saturation: Float
    clarity: Float
    dehaze: Float
    texture: Float
    grain: GrainSettings
    vignette: VignetteSettings
    colorAdjustments: ColorAdjustments
    splitToning: SplitToningSettings
    sharpening: Float
    sharpenRadius: Float
    sharpenDetail: Float
    sharpenEdgeMasking: Float
    luminanceSmoothing: Float
    luminanceDetail: Float
    luminanceContrast: Float
    noiseReduction: NoiseReductionSettings
  }

  type GrainSettings {
    amount: Float
    size: Float
    roughness: Float
    frequency: Float
  }

  type VignetteSettings {
    amount: Float
    midpoint: Float
    feather: Float
    roundness: Float
    style: String
  }

  type ColorAdjustments {
    red: ColorChannel
    orange: ColorChannel
    yellow: ColorChannel
    green: ColorChannel
    aqua: ColorChannel
    blue: ColorChannel
    purple: ColorChannel
    magenta: ColorChannel
  }

  type ColorChannel {
    hue: Float
    saturation: Float
    luminance: Float
  }

  type NoiseReductionSettings {
    luminance: Float
    detail: Float
    color: Float
    colorDetail: Float
    colorSmoothness: Float
    smoothness: Float
  }

  type ColorGrading {
    shadowHue: Float
    shadowSat: Float
    shadowLuminance: Float
    midtoneHue: Float
    midtoneSat: Float
    midtoneLuminance: Float
    highlightHue: Float
    highlightSat: Float
    highlightLuminance: Float
    blending: Float
    balance: Float
    globalHue: Float
    globalSat: Float
    perceptual: Boolean
  }

  type LensCorrections {
    enableLensProfileCorrections: Boolean
    lensProfileName: String
    lensManualDistortionAmount: Float
    perspectiveUpright: String
    autoLateralCA: Boolean
  }

  type OpticsSettings {
    removeChromaticAberration: Boolean
    vignetteAmount: Float
    vignetteMidpoint: Float
  }

  type TransformSettings {
    perspectiveVertical: Float
    perspectiveHorizontal: Float
    perspectiveRotate: Float
    perspectiveScale: Float
    perspectiveAspect: Float
    autoPerspective: Boolean
  }

  type EffectsSettings {
    postCropVignetteAmount: Float
    postCropVignetteMidpoint: Float
    postCropVignetteFeather: Float
    postCropVignetteRoundness: Float
    postCropVignetteStyle: String
    grainAmount: Float
    grainSize: Float
    grainFrequency: Float
  }

  type CalibrationSettings {
    cameraCalibrationBluePrimaryHue: Float
    cameraCalibrationBluePrimarySaturation: Float
    cameraCalibrationGreenPrimaryHue: Float
    cameraCalibrationGreenPrimarySaturation: Float
    cameraCalibrationRedPrimaryHue: Float
    cameraCalibrationRedPrimarySaturation: Float
    cameraCalibrationShadowTint: Float
    cameraCalibrationVersion: String
  }

  type CropSettings {
    cropTop: Float
    cropLeft: Float
    cropBottom: Float
    cropRight: Float
    cropAngle: Float
    cropConstrainToWarp: Boolean
  }

  type MetadataSettings {
    rating: Int
    label: String
    title: String
    creator: String
    dateCreated: String
  }

  type Preset {
    id: ID!
    title: String!
    slug: String!
    description: String
    xmpUrl: String
    settings: PresetSettings
    toneCurve: ToneCurve
    notes: String
    tags: [Tag]
    thumbnail: String
    creator: User
    filmSim: FilmSim
    likes: [User]
    """Denormalised count of \`likes\`, so a card need not fetch the array."""
    likeCount: Int
    downloads: Int
    isPublished: Boolean
    featured: Boolean
    """
    False for a draft: only its creator sees it until they publish it.
    Older presets have no value and count as public.
    """
    isPublic: Boolean
    """
    The token of this draft's private preview link, or null when it has
    none. Only ever sent to its creator.
    """
    previewToken: String
    comments: [Comment]
    createdAt: String
    updatedAt: String
    beforeImage: Image
    afterImage: Image
    sampleImages: [Image!]

    # Camera & Profile Metadata
    cameraProfileDigest: String
    profileName: String
    lookTableName: String
    version: String
    processVersion: String
    cameraProfile: String
    whiteBalance: String

    # Color Grading
    colorGrading: ColorGrading

    # Lens Corrections
    lensCorrections: LensCorrections

    # Optics
    optics: OpticsSettings

    # Transform
    transform: TransformSettings

    # Effects
    effects: EffectsSettings

    # Calibration
    calibration: CalibrationSettings

    # Crop & Orientation
    crop: CropSettings
    orientation: String

    # Metadata
    metadata: MetadataSettings

    # Other
    hasSettings: Boolean
    rawFileName: String
    snapshot: String
  }

  type CurvePoint {
    x: Float!
    y: Float!
  }

  type ToneCurve {
    rgb: [CurvePoint]
    red: [CurvePoint]
    green: [CurvePoint]
    blue: [CurvePoint]
  }

  type Image {
    id: ID!
    url: String
    publicId: String
    caption: String
    associatedWith: AssociatedWith
    uploader: User
    preset: Preset
    filmSim: FilmSim
    tags: [Tag]
    isBeforeImage: Boolean
    isAfterImage: Boolean
    isFeaturedPhoto: Boolean
    createdAt: String
  }

  type AssociatedWith {
    kind: String!
    item: ID!
  }

  type Comment {
    id: ID!
    author: User!
    content: String!
    preset: Preset
    filmSim: FilmSim
    parent: Comment
    reactions: CommentReactions
    createdAt: String
    updatedAt: String
  }

  type CommentReactions {
    thumbsUp: [User]
    heart: [User]
  }

  type SplitToningSettings {
    shadowHue: Float
    shadowSaturation: Float
    highlightHue: Float
    highlightSaturation: Float
    balance: Float
  }

  input CurvePointInput {
    x: Float!
    y: Float!
  }

  input ToneCurveInput {
    rgb: [CurvePointInput!]
    red: [CurvePointInput!]
    green: [CurvePointInput!]
    blue: [CurvePointInput!]
  }

  input ImageMetaInput {
    caption: String
    presetId: ID
    filmSimId: ID
    tagIds: [ID!]
  }

  input SampleImageInput {
    url: String!
    publicId: String!
  }

  input ImageInput {
    url: String!
    publicId: String!
    associatedWith: AssociatedWithInput
  }

  input AssociatedWithInput {
    kind: String!
    item: ID!
  }

  input CreateCommentInput {
    content: String!
    presetId: ID
    filmSimId: ID
    parentId: ID
  }

  input SplitToningSettingsInput {
    shadowHue: Float
    shadowSaturation: Float
    highlightHue: Float
    highlightSaturation: Float
    balance: Float
  }

  input PresetSettingsInput {
    exposure: Float
    contrast: Float
    highlights: Float
    shadows: Float
    whites: Float
    blacks: Float
    temp: Float
    tint: Float
    vibrance: Float
    saturation: Float
    clarity: Float
    dehaze: Float
    texture: Float
    grain: GrainSettingsInput
    vignette: VignetteSettingsInput
    colorAdjustments: ColorAdjustmentsInput
    splitToning: SplitToningSettingsInput
    sharpening: Float
    sharpenRadius: Float
    sharpenDetail: Float
    sharpenEdgeMasking: Float
    luminanceSmoothing: Float
    luminanceDetail: Float
    luminanceContrast: Float
    noiseReduction: NoiseReductionSettingsInput
  }

  input GrainSettingsInput {
    amount: Float
    size: Float
    roughness: Float
    frequency: Float
  }

  input VignetteSettingsInput {
    amount: Float
    midpoint: Float
    feather: Float
    roundness: Float
    style: String
  }

  input ColorAdjustmentsInput {
    red: ColorChannelInput
    orange: ColorChannelInput
    yellow: ColorChannelInput
    green: ColorChannelInput
    aqua: ColorChannelInput
    blue: ColorChannelInput
    purple: ColorChannelInput
    magenta: ColorChannelInput
  }

  input ColorChannelInput {
    hue: Float
    saturation: Float
    luminance: Float
  }

  input NoiseReductionSettingsInput {
    luminance: Float
    detail: Float
    color: Float
    colorDetail: Float
    colorSmoothness: Float
    smoothness: Float
  }

  input ColorGradingInput {
    shadowHue: Float
    shadowSat: Float
    shadowLuminance: Float
    midtoneHue: Float
    midtoneSat: Float
    midtoneLuminance: Float
    highlightHue: Float
    highlightSat: Float
    highlightLuminance: Float
    blending: Float
    balance: Float
    globalHue: Float
    globalSat: Float
    perceptual: Boolean
  }

  input LensCorrectionsInput {
    enableLensProfileCorrections: Boolean
    lensProfileName: String
    lensManualDistortionAmount: Float
    perspectiveUpright: String
    autoLateralCA: Boolean
  }

  input OpticsSettingsInput {
    removeChromaticAberration: Boolean
    vignetteAmount: Float
    vignetteMidpoint: Float
  }

  input TransformSettingsInput {
    perspectiveVertical: Float
    perspectiveHorizontal: Float
    perspectiveRotate: Float
    perspectiveScale: Float
    perspectiveAspect: Float
    autoPerspective: Boolean
  }

  input EffectsSettingsInput {
    postCropVignetteAmount: Float
    postCropVignetteMidpoint: Float
    postCropVignetteFeather: Float
    postCropVignetteRoundness: Float
    postCropVignetteStyle: String
    grainAmount: Float
    grainSize: Float
    grainFrequency: Float
  }

  input CalibrationSettingsInput {
    cameraCalibrationBluePrimaryHue: Float
    cameraCalibrationBluePrimarySaturation: Float
    cameraCalibrationGreenPrimaryHue: Float
    cameraCalibrationGreenPrimarySaturation: Float
    cameraCalibrationRedPrimaryHue: Float
    cameraCalibrationRedPrimarySaturation: Float
    cameraCalibrationShadowTint: Float
    cameraCalibrationVersion: String
  }

  input CropSettingsInput {
    cropTop: Float
    cropLeft: Float
    cropBottom: Float
    cropRight: Float
    cropAngle: Float
    cropConstrainToWarp: Boolean
  }

  input MetadataSettingsInput {
    rating: Int
    label: String
    title: String
    creator: String
    dateCreated: String
  }

  input CreatePresetInput {
    title: String!
    slug: String!
    description: String
    xmpUrl: String
    settings: PresetSettingsInput
    toneCurve: ToneCurveInput
    notes: String
    tagIds: [ID!]
    filmSimId: ID
    sampleImageIds: [ID!]

    # New comprehensive settings
    cameraProfileDigest: String
    profileName: String
    lookTableName: String
    version: String
    processVersion: String
    cameraProfile: String
    whiteBalance: String
    colorGrading: ColorGradingInput
    lensCorrections: LensCorrectionsInput
    optics: OpticsSettingsInput
    transform: TransformSettingsInput
    effects: EffectsSettingsInput
    calibration: CalibrationSettingsInput
    crop: CropSettingsInput
    orientation: String
    metadata: MetadataSettingsInput
    hasSettings: Boolean
    rawFileName: String
    snapshot: String
  }

  input UpdatePresetInput {
    """false keeps the preset a draft only you see; true publishes it."""
    isPublic: Boolean
    title: String
    description: String
    xmpUrl: String
    settings: PresetSettingsInput
    toneCurve: ToneCurveInput
    notes: String
    tagIds: [ID!]
    filmSimId: ID
    sampleImageIds: [ID!]

    # New comprehensive settings
    cameraProfileDigest: String
    profileName: String
    lookTableName: String
    version: String
    processVersion: String
    cameraProfile: String
    whiteBalance: String
    colorGrading: ColorGradingInput
    lensCorrections: LensCorrectionsInput
    optics: OpticsSettingsInput
    transform: TransformSettingsInput
    effects: EffectsSettingsInput
    calibration: CalibrationSettingsInput
    crop: CropSettingsInput
    orientation: String
    metadata: MetadataSettingsInput
    hasSettings: Boolean
    rawFileName: String
    snapshot: String
  }

  type PaginatedPresets {
    presets: [Preset!]!
    totalCount: Int!
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    currentPage: Int!
    totalPages: Int!
  }

  """
  Typed replacement for the untyped listPresets \`filter\` blob. Every field
  here is allow-listed by server/utils/contentFilters.js before it reaches
  Mongo.
  """
  input PresetFilterInput {
    tagId: ID
    featured: Boolean
    """Restrict to these presets, e.g. the members of a user list."""
    ids: [ID!]
    """
    Exact title match. Superseded by the \`search\` argument, which every
    client consumer now uses. Kept for the same one-release deprecation
    window as \`filter: JSON\` so a client deployed before the server does
    not break mid-rollout; delete both together.
    """
    title: String
  }

  extend type Query {
    """\`preview\` is the token from a draft's preview link."""
    getPreset(slug: String!, preview: String): Preset
    getPresetById(id: ID!): Preset
    """
    \`filter\` is deprecated in favour of \`where\` and is accepted for one
    release only, per docs/plans/c1-c3-delivery-plan.md. Both arguments are
    validated by the same allow-listing builder; \`where\` wins on conflict.
    """
    listPresets(
      filter: JSON
      where: PresetFilterInput
      """
      Free-text search over title, description, notes and tag names. Escaped
      server-side and matched case-insensitively.
      """
      search: String
      """Defaults to NEWEST."""
      sort: ContentSort
      page: Int
      limit: Int
    ): PaginatedPresets!
  }

  extend type Mutation {
    uploadPreset(
      title: String!
      description: String
      settings: PresetSettingsInput!
      toneCurve: ToneCurveInput
      notes: String
      tags: [String!]!
      beforeImage: ImageInput
      afterImage: ImageInput
      sampleImages: [ImageInput!]
      xmpUrl: String

      # New comprehensive settings
      cameraProfileDigest: String
      profileName: String
      lookTableName: String
      version: String
      processVersion: String
      cameraProfile: String
      whiteBalance: String
      colorGrading: ColorGradingInput
      lensCorrections: LensCorrectionsInput
      optics: OpticsSettingsInput
      transform: TransformSettingsInput
      effects: EffectsSettingsInput
      calibration: CalibrationSettingsInput
      crop: CropSettingsInput
      orientation: String
      metadata: MetadataSettingsInput
      hasSettings: Boolean
      rawFileName: String
      snapshot: String
      """False saves the preset as a draft only you can see."""
      isPublic: Boolean
    ): Preset!
    createPreset(input: CreatePresetInput!): Preset
    updatePreset(id: ID!, input: UpdatePresetInput!): Preset
    deletePreset(id: ID!): Boolean
    """Turn a draft's private preview link on (a new token) or off."""
    setPresetPreviewLink(id: ID!, enabled: Boolean!): Preset!
    likePreset(presetId: ID!): Boolean
    unlikePreset(presetId: ID!): Boolean
    downloadPreset(presetId: ID!): Boolean
    makePresetFeatured(presetId: ID!): Preset
    removePresetFeatured(presetId: ID!): Preset
  }
`;

module.exports = typeDefs;
