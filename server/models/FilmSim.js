const mongoose = require("mongoose");
const { Schema } = mongoose;

const filmSimSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },

    type: {
      type: String,
      enum: ["fujifilm-native", "custom-recipe"],
      default: "custom-recipe",
    },

    settings: {
      // null encodes DR-Auto (the client form's "Auto" option); the
      // default only applies when the field is absent entirely. See #102.
      dynamicRange: { type: Number, default: 100 },
      highlight: { type: Number, default: 0 },
      shadow: { type: Number, default: 0 },
      colour: { type: Number, default: 0 },
      sharpness: { type: Number, default: 0 },
      noiseReduction: { type: Number, default: 0 },
      grainEffect: { type: String, default: "OFF" },
      clarity: { type: Number, default: 0 },
      whiteBalance: { type: String, default: "auto" },
      wbShift: {
        r: { type: Number, default: 0 },
        b: { type: Number, default: 0 },
      },
      filmSimulation: { type: String, default: "" },
      colorChromeEffect: { type: String, default: "OFF" },
      colorChromeFxBlue: { type: String, default: "OFF" },
    },

    toneCurve: {
      rgb: [
        {
          x: Number,
          y: Number,
        },
      ],
      red: [
        {
          x: Number,
          y: Number,
        },
      ],
      green: [
        {
          x: Number,
          y: Number,
        },
      ],
      blue: [
        {
          x: Number,
          y: Number,
        },
      ],
    },

    tags: [{ type: Schema.Types.ObjectId, ref: "Tag" }],

    sampleImages: [{ type: Schema.Types.ObjectId, ref: "Image" }],

    thumbnail: String, // URL to the thumbnail image

    creator: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recommendedPresets: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Preset" },
    ],

    // Sensor generations this recipe was designed for (e.g. "X-Trans III").
    compatibleSensors: [String],

    // Deprecated: superseded by compatibleSensors (held sensor names, not cameras).
    compatibleCameras: [String],

    notes: String,

    comments: [{ type: Schema.Types.ObjectId, ref: "Comment" }],

    // The users who liked this film sim. Declared as a Number until #128:
    // GraphQL has always advertised `likes: [User]`, so any list query that
    // selected the field threw "Expected Iterable" at serialisation time. The
    // numeric value could not be turned back into a user list, so
    // scripts/backfill-filmsim-likes.js preserves it as likeCount and starts
    // likes[] empty.
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],

    // Denormalised count of likes[], maintained by $inc in the like/unlike
    // mutations so a sort by popularity never has to load the array.
    likeCount: {
      type: Number,
      default: 0,
    },

    saveCount: {
      type: Number,
      default: 0,
    },

    downloads: {
      type: Number,
      default: 0,
    },

    // download +3, save +2, like +1 — see the note on Preset.popularityScore.
    popularityScore: {
      type: Number,
      default: 0,
    },

    isPublic: {
      type: Boolean,
      default: true,
    },

    // When the recipe first went public; Newest sorts by it, so a draft
    // published weeks after it was made still arrives at the top. New
    // documents stamp it from isPublic (declared above, so its default is
    // already applied); publishing a draft later sets it in the update
    // resolver. Older recipes were backfilled from createdAt.
    publishedAt: {
      type: Date,
      default: function () {
        return this.isPublic === false ? null : new Date();
      },
    },

    // A draft's private preview link opens it for anyone holding the token,
    // until its creator turns the link off. Never listed: the GraphQL field
    // only resolves for the creator (draftVisibility.resolvePreviewToken).
    previewToken: { type: String, default: null },

    featured: {
      type: Boolean,
      default: false,
    },

    // Basic Settings
    version: String,
    processVersion: String,
    cameraProfile: String,
    toneCurveName: String,

    // Exposure and Tone
    exposure: Number,
    contrast: Number,
    highlights: Number,
    shadows: Number,
    whites: Number,
    blacks: Number,
    texture: Number,
    dehaze: Number,

    // Grain Settings
    grain: {
      amount: Number,
      size: Number,
      frequency: Number,
    },

    // Vignette
    vignette: {
      amount: Number,
    },

    // Color Adjustments
    colorAdjustments: {
      red: {
        hue: Number,
        saturation: Number,
        luminance: Number,
      },
      orange: {
        saturation: Number,
        luminance: Number,
      },
      yellow: {
        hue: Number,
        saturation: Number,
        luminance: Number,
      },
      green: {
        hue: Number,
        saturation: Number,
      },
      blue: {
        hue: Number,
        saturation: Number,
      },
    },

    // Split Toning
    splitToning: {
      shadowHue: Number,
      shadowSaturation: Number,
      highlightHue: Number,
      highlightSaturation: Number,
      balance: Number,
    },
  },
  { timestamps: true }
);

// Add text index for search functionality
filmSimSchema.index({ name: "text", description: "text", tags: "text" });

// Sort indexes for the discovery grid, mirroring Preset. Mongo allows only one
// text index per collection, so the one above stays as it is; the `search`
// argument uses an escaped-regex $or and the text-index replacement is
// deferred (see the delivery plan).
filmSimSchema.index({ createdAt: -1 });
filmSimSchema.index({ publishedAt: -1 });
filmSimSchema.index({ downloads: -1 });
filmSimSchema.index({ likeCount: -1 });
filmSimSchema.index({ saveCount: -1 });
filmSimSchema.index({ popularityScore: -1 });
filmSimSchema.index({ featured: 1 });

module.exports = mongoose.model("FilmSim", filmSimSchema);
