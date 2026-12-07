const { gql } = require("apollo-server-express");

module.exports = gql`
  extend type Query {
    getImage(id: ID!): Image
    listImagesByPreset(presetId: ID!): [Image!]!
    getFeaturedPhoto: Image
  }

  extend type Mutation {
    makeFeaturedPhoto(imageId: ID!): Image
    "Any signed-in member. Adds their photo (an image uploaded to VISOR's Cloudinary) to a preset's samples."
    addPhotoToPreset(presetId: ID!, imageUrl: String!, caption: String): Image!
    removeFeaturedPhoto(imageId: ID!): Image

    "Creator only. Moves the photo to the front of sampleImages, which cards show."
    setFilmSimMainPhoto(filmSimId: ID!, imageId: ID!): Boolean!
    "Creator only. A film simulation always keeps at least one photo."
    deleteFilmSimPhoto(filmSimId: ID!, imageId: ID!): Boolean!
    "Creator or admin. Any of the preset's photos; cards show it instead of the after image."
    setPresetCoverPhoto(presetId: ID!, imageId: ID!): Boolean!
    "Creator or admin. Cards go back to the after image."
    clearPresetCoverPhoto(presetId: ID!): Boolean!
    "Creator or admin. Sample photos only; the before/after pair can't be deleted."
    deletePresetPhoto(presetId: ID!, imageId: ID!): Boolean!
  }
`;
