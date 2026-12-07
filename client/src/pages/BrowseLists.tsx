import React, { useState, useCallback, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  InputBase,
  CircularProgress,
  Alert,
  Button,
  Stack,
} from "@mui/material";
import { useQuery } from "@apollo/client";
import { BROWSE_USER_LISTS } from "@/features/lists/graphql/lists";
import ListRow from "@/features/lists/components/ListRow";
import PageHeader from "../components/ui/PageHeader";
import { listCoverGridSx } from "@/features/lists/listCoverGrid";
import SearchIcon from "@mui/icons-material/Search";
import { getErrorMessage } from "../utils/errorHandling";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

interface UserList {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    username: string;
    avatar?: string;
  };
  presets: Array<{
    id: string;
    title: string;
    slug: string;
    afterImage?: {
      id: string;
      url: string;
    };
    tags?: Array<{
      id: string;
      name: string;
      displayName: string;
    }>;
  }>;
  filmSims: Array<{
    id: string;
    name: string;
    slug: string;
    sampleImages?: Array<{
      id: string;
      url: string;
    }>;
  }>;
}

interface BrowseUserListsData {
  browseUserLists: {
    lists: UserList[];
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

const BrowseLists: React.FC = () => {
  useDocumentMeta({ title: "Lists" });
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, loading, error } = useQuery<BrowseUserListsData>(
    BROWSE_USER_LISTS,
    {
      variables: {
        search: debouncedSearch || undefined,
        page,
        limit,
      },
    }
  );

  const handleLoadMore = useCallback(() => {
    if (data?.browseUserLists.hasNextPage) {
      setPage((prev) => prev + 1);
    }
  }, [data?.browseUserLists.hasNextPage]);

  const lists = data?.browseUserLists.lists || [];
  const totalCount = data?.browseUserLists.totalCount || 0;
  const hasNextPage = data?.browseUserLists.hasNextPage || false;

  return (
    <Container maxWidth="lg" sx={{ py: 4, mb: 12 }}>
      <PageHeader
        title="Lists"
        standfirst="Collections of presets and film sims, put together by the community."
        actions={
          <InputBase
            placeholder="Search lists"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            inputProps={{ "aria-label": "Search lists" }}
            startAdornment={
              <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />
            }
            sx={{
              width: { xs: "100%", sm: 260 },
              height: 40,
              px: 1.75,
              borderRadius: 999,
              backgroundColor: "action.hover",
            }}
          />
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          Error loading lists: {getErrorMessage(error)}
        </Alert>
      )}

      {!loading && lists.length === 0 && (
        <Box sx={{ py: 8, borderTop: 1, borderColor: "divider" }}>
          <Typography sx={{ fontSize: "1.25rem", fontWeight: 600, mb: 1 }}>
            {debouncedSearch
              ? `No lists match \u201c${debouncedSearch}\u201d`
              : "No public lists yet"}
          </Typography>
          <Typography color="text.secondary">
            {debouncedSearch
              ? "Try a different word."
              : "Make a list of your favourites and share it."}
          </Typography>
        </Box>
      )}

      {lists.length > 0 && (
        <>
          {debouncedSearch && (
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {totalCount} {totalCount === 1 ? "list" : "lists"} for
              {` \u201c${debouncedSearch}\u201d`}
            </Typography>
          )}

          <Box sx={{ ...listCoverGridSx, mb: 6 }}>
            {lists.map((list) => (
              <ListRow
                key={list.id}
                id={list.id}
                name={list.name}
                description={list.description}
                owner={list.owner}
                isFeatured={list.isFeatured || false}
                presets={list.presets}
                filmSims={list.filmSims}
              />
            ))}
          </Box>

          {hasNextPage && (
            <Stack direction="row" justifyContent="center">
              <Button
                variant="outlined"
                onClick={handleLoadMore}
                disabled={loading}
                sx={{ minWidth: 200, borderRadius: 999 }}
              >
                {loading ? <CircularProgress size={22} /> : "More lists"}
              </Button>
            </Stack>
          )}
        </>
      )}

      {loading && lists.length === 0 && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      )}
    </Container>
  );
};

export default BrowseLists;
