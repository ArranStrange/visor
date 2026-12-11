const { gql } = require("apollo-server-express");

module.exports = gql`
  type UserList {
    id: ID!
    name: String!
    description: String
    owner: User!
    presets: [Preset]
    filmSims: [FilmSim]
    isFavouriteList: Boolean
    isPublic: Boolean
    isFeatured: Boolean
    collaborators: [User]
    createdAt: String
    updatedAt: String
  }

  input CreateUserListInput {
    name: String!
    description: String
    isPublic: Boolean
  }

  input UpdateUserListInput {
    name: String
    description: String
    isPublic: Boolean
  }

  extend type Query {
    getUserLists(userId: ID!): [UserList]
    getUserList(id: ID!): UserList
    browseUserLists(
      search: String
      page: Int
      limit: Int
      sort: ListSort
      "Only this member's public lists."
      ownerId: ID
    ): UserListConnection
    featuredUserLists: [UserList]
    tagCollections(limit: Int): [TagCollection!]!
  }

  """
  A collection VISOR builds from a popular tag, shown beside members' lists.
  itemCount is every preset and film sim with the tag; presets and filmSims
  hold the most popular few.
  """
  type TagCollection {
    id: ID!
    tag: Tag!
    itemCount: Int!
    presets: [Preset!]!
    filmSims: [FilmSim!]!
  }

  "How browseUserLists orders lists. UPDATED is the default."
  enum ListSort {
    UPDATED
    NEWEST
    MOST_ITEMS
  }

  type UserListConnection {
    lists: [UserList]
    totalCount: Int
    hasNextPage: Boolean
    hasPreviousPage: Boolean
  }

  extend type Mutation {
    createUserList(input: CreateUserListInput!): UserList
    updateUserList(id: ID!, input: UpdateUserListInput!): UserList!
    deleteUserList(id: ID!): Boolean
    addToUserList(listId: ID!, presetIds: [ID!], filmSimIds: [ID!]): UserList
    removeFromUserList(listId: ID!, presetId: ID, filmSimId: ID): UserList
    featureUserList(id: ID!): UserList!
    unfeatureUserList(id: ID!): UserList!
  }
`;
