import { gql } from "@apollo/client";
import type { TagSummary } from "../types/graphql";

export interface SearchTagsQueryData {
  searchTags?: Array<TagSummary | null> | null;
}

export const SEARCH_TAGS_OPTIONS = {
  errorPolicy: "all" as const,
};

// Only tags that are on at least one preset or film sim, so a tag in a row
// never leads to an empty page.
export const SEARCH_TAGS = gql`
  query SearchTags($search: String, $category: String, $limit: Int) {
    searchTags(search: $search, category: $category, limit: $limit) {
      id
      name
      displayName
    }
  }
`;

export const GET_TAGS = gql`
  query GetTags {
    getTags {
      id
      name
      displayName
    }
  }
`;
