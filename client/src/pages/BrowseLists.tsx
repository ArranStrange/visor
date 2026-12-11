import React, { useState, useCallback, useEffect, useMemo } from "react";
import {
  Box,
  Container,
  Typography,
  InputBase,
  CircularProgress,
  Alert,
  Button,
  Stack,
  Chip,
  MenuItem,
  TextField,
  InputAdornment,
  Tooltip,
} from "@mui/material";
import SortIcon from "@mui/icons-material/Sort";
import CheckIcon from "@mui/icons-material/Check";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import { useQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import {
  BROWSE_USER_LISTS,
  TAG_COLLECTIONS,
  type ListSort,
  type TagCollectionsData,
} from "@/features/lists/graphql/lists";
import { useCamera } from "../context/CameraContext";
import { nameCameras } from "@/features/compatibility/multiCamera";
import { listCameraFit } from "@/features/lists/cameraFit";
import { FILTER_CONTROL_HEIGHT } from "../components/ui/SortControl";
import ListRow from "@/features/lists/components/ListRow";
import ListCover from "@/features/lists/components/ListCover";
import PageHeader from "../components/ui/PageHeader";
import { FilmstripCover } from "../components/ui/FeaturedListHero";
import { editorialRows } from "@/features/lists/editorialRows";
import { listPhotos } from "@/features/lists/hooks/useListFilmstrip";
import { pluralize } from "@/utils/pluralize";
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
    thumbnail?: string | null;
    afterImage?: {
      id: string;
      url: string;
    };
    sampleImages?: Array<{ url: string }>;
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
    compatibleSensors?: string[] | null;
    settings?: {
      filmSimulation?: string | null;
      clarity?: number | null;
      grainEffect?: string | null;
      colorChromeEffect?: string | null;
      colorChromeFxBlue?: string | null;
    } | null;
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

/** Tags are often stored in lower case; a collection reads as a title. */
const collectionTitle = (name: string) =>
  name.charAt(0).toUpperCase() + name.slice(1);

/** Lists load in whole rounds of the spread, pair, trio rhythm. */
const PAGE_SIZE = 24;
const MAX_LOADED = 96;

const sectionHeadingSx = {
  fontWeight: 800,
  letterSpacing: "-0.03em",
  lineHeight: 1.05,
  fontSize: { xs: "1.875rem", md: "2.5rem" },
  m: 0,
} as const;

const kickerSx = {
  fontSize: "0.6875rem",
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "text.secondary",
  mb: 1,
} as const;

/** One row of the rhythm: a spread alone, a pair or a trio. */
const rowGridSx = (count: number) => ({
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0,1fr)",
    sm: count === 1 ? "minmax(0,1fr)" : "repeat(2, minmax(0,1fr))",
    lg: `repeat(${count}, minmax(0,1fr))`,
  },
  columnGap: { xs: 2, md: 3 },
  rowGap: { xs: 4, md: 6 },
});

const rhythmSx = {
  display: "flex",
  flexDirection: "column",
  gap: { xs: 4, md: 7 },
} as const;

const SORT_OPTIONS: ReadonlyArray<{ value: ListSort; label: string }> = [
  { value: "UPDATED", label: "Recently updated" },
  { value: "NEWEST", label: "Newest" },
  { value: "MOST_ITEMS", label: "Most items" },
];

const controlSx = {
  height: FILTER_CONTROL_HEIGHT,
  borderRadius: FILTER_CONTROL_HEIGHT / 2,
  fontSize: "0.875rem",
} as const;

const BrowseLists: React.FC = () => {
  useDocumentMeta({ title: "Lists" });
  const navigate = useNavigate();
  const { cameraKeys, cameras } = useCamera();
  const cameraNames = nameCameras(cameras.map((c) => c.name));
  const [sort, setSort] = useState<ListSort>("UPDATED");
  const [fitsOnly, setFitsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setLimit(PAGE_SIZE);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, previousData, loading, error } = useQuery<BrowseUserListsData>(
    BROWSE_USER_LISTS,
    {
      variables: {
        search: debouncedSearch || undefined,
        page: 1,
        limit,
        sort,
      },
    }
  );
  const collections = useQuery<TagCollectionsData>(TAG_COLLECTIONS, {
    variables: { limit: 6 },
  });

  // Keep the lists on screen while "More lists" loads the longer page.
  const shown = data ?? (limit > PAGE_SIZE ? previousData : undefined);
  const loaded = useMemo(() => shown?.browseUserLists.lists ?? [], [shown]);

  // How many of each list's film sims the user's cameras can shoot.
  const fitById = useMemo(
    () =>
      new Map(loaded.map((l) => [l.id, listCameraFit(l.filmSims, cameraKeys)])),
    [loaded, cameraKeys]
  );
  // "Fits my camera" keeps lists whose every film sim fits. Presets work on
  // any camera, so a list of only presets stays.
  const filtering = fitsOnly && cameraKeys.length > 0;
  const lists = useMemo(
    () =>
      filtering
        ? loaded.filter((l) => {
            const fit = fitById.get(l.id);
            return !fit || fit.fits === fit.total;
          })
        : loaded,
    [loaded, filtering, fitById]
  );
  const totalCount = shown?.browseUserLists.totalCount || 0;
  const hasNextPage =
    (shown?.browseUserLists.hasNextPage || false) && limit < MAX_LOADED;

  const handleLoadMore = useCallback(() => {
    setLimit((prev) => Math.min(prev + PAGE_SIZE, MAX_LOADED));
  }, []);

  // The page opens on the featured list, or the one with the most photos,
  // as a full-width filmstrip cover; it isn't repeated in the rows below.
  const searching = Boolean(debouncedSearch);
  const cover = useMemo(() => {
    if (searching || lists.length === 0) return null;
    const ranked = lists
      .map((list) => ({ list, photos: listPhotos(list) }))
      .filter((c) => c.photos.length > 0)
      .sort(
        (a, b) =>
          Number(Boolean(b.list.isFeatured)) -
            Number(Boolean(a.list.isFeatured)) ||
          b.photos.length - a.photos.length
      );
    return ranked[0] ?? null;
  }, [lists, searching]);

  const rows = useMemo(
    () =>
      // In the chosen sort order, so the rhythm never reorders lists.
      editorialRows(lists.filter((l) => l.id !== cover?.list.id)),
    [lists, cover]
  );

  const tagSets = useMemo(
    () => collections.data?.tagCollections ?? [],
    [collections.data]
  );
  const collectionRows = useMemo(
    () => editorialRows(tagSets, (c) => listPhotos(c).length),
    [tagSets]
  );

  return (
    <>
      {cover && (
        <FilmstripCover
          variant="page"
          list={cover.list}
          featured={Boolean(cover.list.isFeatured)}
          photos={cover.photos}
          onOpen={() => navigate(`/list/${cover.list.id}`)}
        />
      )}

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, mb: 12 }}>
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

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            mb: { xs: 3, md: 4 },
          }}
        >
          {cameraKeys.length > 0 ? (
            // Never narrow the lists silently: filled with a tick while it
            // filters, outlined when it doesn't.
            <Tooltip
              title={
                filtering
                  ? `Showing lists whose film sims all fit your ${cameraNames}. Click to show every list.`
                  : `Only show lists whose film sims fit your ${cameraNames}`
              }
            >
              <Chip
                variant={filtering ? "filled" : "outlined"}
                color={filtering ? "primary" : "default"}
                icon={
                  filtering ? (
                    <CheckIcon fontSize="small" />
                  ) : (
                    <CameraAltOutlinedIcon fontSize="small" />
                  )
                }
                label={`Fits my ${cameraNames}`}
                aria-pressed={filtering}
                onClick={() => setFitsOnly((on) => !on)}
                sx={{
                  ...controlSx,
                  px: 0.75,
                  fontWeight: 600,
                  minWidth: 0,
                  "& .MuiChip-icon": { ml: 0.5 },
                  ...(!filtering && {
                    borderColor: "divider",
                    color: "text.secondary",
                  }),
                }}
              />
            </Tooltip>
          ) : (
            <Box />
          )}
          <TextField
            select
            size="small"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as ListSort);
              setLimit(PAGE_SIZE);
            }}
            sx={{
              flexShrink: 0,
              "& .MuiOutlinedInput-root": { ...controlSx, pl: 1.25 },
            }}
            slotProps={{
              htmlInput: { "aria-label": "Sort lists" },
              input: {
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0.5 }}>
                    <SortIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          >
            {SORT_OPTIONS.map(({ value, label }) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            Error loading lists: {getErrorMessage(error)}
          </Alert>
        )}

        {!loading && lists.length === 0 && (
          <Box sx={{ py: 8, borderTop: 1, borderColor: "divider" }}>
            <Typography sx={{ fontSize: "1.25rem", fontWeight: 600, mb: 1 }}>
              {filtering && loaded.length > 0
                ? `None of these lists fit your ${cameraNames} yet`
                : debouncedSearch
                  ? `No lists match \u201c${debouncedSearch}\u201d`
                  : "No public lists yet"}
            </Typography>
            <Typography color="text.secondary">
              {filtering && loaded.length > 0
                ? "Turn off the camera filter to see every list."
                : debouncedSearch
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

            <Box sx={{ ...rhythmSx, mb: 6 }}>
              {rows.map((row) => (
                <Box
                  key={row.items.map((l) => l.id).join("-")}
                  sx={rowGridSx(row.items.length)}
                >
                  {row.items.map((list) => (
                    <ListRow
                      key={list.id}
                      id={list.id}
                      name={list.name}
                      description={list.description}
                      owner={list.owner}
                      isFeatured={list.isFeatured || false}
                      presets={list.presets}
                      filmSims={list.filmSims}
                      size={row.size}
                      fit={fitById.get(list.id)}
                      fitCameras={cameraNames}
                    />
                  ))}
                </Box>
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

        {!searching && tagSets.length > 0 && (
          <Box
            component="section"
            aria-labelledby="visor-collections"
            sx={{
              mt: { xs: 8, md: 12 },
              pt: { xs: 4, md: 6 },
              borderTop: 1,
              borderColor: "divider",
            }}
          >
            <Typography component="p" sx={kickerSx}>
              From VISOR
            </Typography>
            <Typography id="visor-collections" component="h2" sx={sectionHeadingSx}>
              Collections
            </Typography>
            <Typography
              color="text.secondary"
              sx={{ mt: 1, mb: { xs: 3, md: 4 }, maxWidth: 620 }}
            >
              Gathered from the looks people tag most, and kept up to date as
              new presets and film sims arrive.
            </Typography>
            <Box sx={rhythmSx}>
              {collectionRows.map((row) => (
                <Box
                  key={row.items.map((c) => c.id).join("-")}
                  sx={rowGridSx(row.items.length)}
                >
                  {row.items.map((c) => (
                    <ListCover
                      key={c.id}
                      id={c.id}
                      name={collectionTitle(c.tag.displayName)}
                      presets={c.presets}
                      filmSims={c.filmSims}
                      itemCount={c.itemCount}
                      size={row.size}
                      badge="From VISOR"
                      to={`/search?tag=${encodeURIComponent(c.tag.displayName)}`}
                      byline={
                        <span>
                          {pluralize(c.itemCount, "preset and film sim", "presets and film sims")}
                        </span>
                      }
                    />
                  ))}
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Container>
    </>
  );
};

export default BrowseLists;
