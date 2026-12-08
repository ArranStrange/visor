import React, { useCallback } from "react";
import { NetworkStatus, useQuery } from "@apollo/client";
import { useSearchParams } from "react-router-dom";
import { Alert, Box, Button, Skeleton, Typography, alpha } from "@mui/material";
import { useContentType } from "../../context/ContentTypeFilter";
import {
  GET_ALL_PRESETS,
  type ListPresetsQueryData,
  type ListPresetsQueryVariables,
} from "@/features/presets/graphql/presets";
import {
  GET_ALL_FILMSIMS,
  type ListFilmSimsQueryData,
  type ListFilmSimsQueryVariables,
} from "@/features/film-sims/graphql/filmSims";
import StaggeredGrid from "./StaggeredGrid";
import WallEnd from "./WallEnd";
import { useWallBreaks } from "./useWallBreaks";
import { useShuffle } from "../../context/ShuffleContext";
import { cardRadius } from "@/theme/cardOverlays";
import { ContentGridItem } from "./content-grid-item";
import { fetchNextContentPages } from "./content-grid-pagination";
import {
  buildGridContent,
  GridContentData,
  GridContentType,
} from "./content-grid-data";
import type { FilmSimFilterInput, PresetFilterInput } from "@/types/graphql";
import { getErrorMessage } from "../../utils/errorHandling";
import { useWallScrollRestoration } from "../../hooks/useWallScrollRestoration";

interface ContentGridLoaderProps {
  contentType?: GridContentType;
  /**
   * Typed list filters. Presets and film sims take different inputs (only
   * film sims have a sensor), so they are passed separately rather than as
   * one blob that would have to be split here.
   */
  presetWhere?: PresetFilterInput;
  filmSimWhere?: FilmSimFilterInput;
  /**
   * Free-text search, applied server-side. Pass the debounced value: every
   * distinct term is its own Apollo cache entry and its own round trip.
   */
  search?: string;
  customData?: readonly unknown[];
  renderItem?: (item: GridContentData) => React.ReactNode;
  /** Shown as a "Clear filters" button when nothing matches. */
  onClearFilters?: () => void;
  /**
   * Set full-width editorial breaks (a featured look, a list, a creator)
   * into the wall every couple of dozen cards. For browsing, not results.
   */
  editorial?: boolean;
}

// Placeholder tiles while the first page loads, in varied heights so the
// grid doesn't jump much when the real cards arrive.
const SKELETON_HEIGHTS = [260, 200, 300, 220, 280, 240, 210, 290];

const GridSkeleton: React.FC = () => (
  <Box
    aria-busy="true"
    aria-label="Loading results"
    sx={{
      display: "grid",
      gridTemplateColumns: {
        xs: "repeat(2, 1fr)",
        sm: "repeat(3, 1fr)",
        md: "repeat(4, 1fr)",
        lg: "repeat(5, 1fr)",
      },
      gap: { xs: "8px", sm: "14px" },
      alignItems: "start",
    }}
  >
    {SKELETON_HEIGHTS.map((height, i) => (
      <Skeleton
        key={i}
        variant="rounded"
        height={height}
        animation="wave"
        sx={{ borderRadius: cardRadius }}
      />
    ))}
  </Box>
);

// A soft fade pinned to the bottom of the screen over the grid, so a cut-off
// row reads as "keep scrolling" rather than the end. It sits in its own space
// after the grid, so once you reach the end it settles there and covers
// nothing.
const ScrollFade: React.FC = () => (
  <Box
    aria-hidden
    sx={{
      position: "sticky",
      bottom: 0,
      height: { xs: 48, sm: 72 },
      pointerEvents: "none",
      zIndex: 2,
      // Eased stops rather than a straight two-stop ramp: a linear fade
      // shows a hard line where it starts. This one creeps in and only
      // deepens near the edge.
      background: (theme) => {
        const bg = theme.palette.background.default;
        const stops = [
          [0, 0],
          [0.15, 0.03],
          [0.3, 0.1],
          [0.45, 0.22],
          [0.6, 0.38],
          [0.75, 0.56],
          [0.9, 0.76],
          [1, 0.88],
        ];
        return `linear-gradient(to bottom, ${stops
          .map(([at, a]) => `${alpha(bg, a)} ${at * 100}%`)
          .join(", ")})`;
      },
    }}
  />
);

const ITEMS_PER_PAGE = 20;

/**
 * The tags that come up most on this wall, leaving out the one it is
 * already filtered by: the likeliest places to go next.
 */
function nextTags(
  content: { data: GridContentData }[],
  exclude: string[],
  max = 8
): string[] {
  const skip = new Set(exclude.map((t) => t.toLowerCase()));
  const counts = new Map<string, number>();
  for (const { data } of content) {
    for (const tag of data.tags ?? []) {
      const name = tag?.displayName?.trim();
      if (!name || skip.has(name.toLowerCase())) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([name]) => name);
}

// Card heights as a multiple of their width, for level columns. These match
// the cards' fixed shapes (CardShell aspectRatio).
const aspectOf = (item: { type: string }) =>
  item.type === "film" ? 3 / 2 : item.type === "buymeacoffee" ? 4 / 5 : 5 / 4;

const ContentGridLoader: React.FC<ContentGridLoaderProps> = ({
  contentType = "all",
  presetWhere,
  filmSimWhere,
  search,
  customData,
  renderItem,
  onClearFilters,
  editorial = false,
}) => {
  // `sort` comes from the shared filter context, the same place randomizeOrder
  // does, so every querying grid honours the control without each caller
  // having to thread it through.
  const { randomizeOrder, sort } = useContentType();
  const { triggerShuffle } = useShuffle();
  const [searchParams] = useSearchParams();
  const activeTagNames = searchParams.getAll("tag");
  const hasCustomData = customData !== undefined;
  const loadPresets = !hasCustomData && contentType !== "films";
  const loadFilmSims = !hasCustomData && contentType !== "presets";
  const presetQuery = useQuery<ListPresetsQueryData, ListPresetsQueryVariables>(
    GET_ALL_PRESETS,
    {
      variables: {
        page: 1,
        limit: ITEMS_PER_PAGE,
        where: presetWhere,
        search,
        sort,
      },
      skip: !loadPresets,
      notifyOnNetworkStatusChange: true,
    }
  );
  const filmSimQuery = useQuery<
    ListFilmSimsQueryData,
    ListFilmSimsQueryVariables
  >(GET_ALL_FILMSIMS, {
    variables: {
      page: 1,
      limit: ITEMS_PER_PAGE,
      where: filmSimWhere,
      search,
      sort,
    },
    skip: !loadFilmSims,
    notifyOnNetworkStatusChange: true,
  });

  const content = buildGridContent({
    contentType,
    customData,
    presetData: presetQuery.data,
    filmSimData: filmSimQuery.data,
  });
  const isLoadingMore =
    presetQuery.networkStatus === NetworkStatus.fetchMore ||
    filmSimQuery.networkStatus === NetworkStatus.fetchMore;
  const loadMore = useCallback(
    () =>
      fetchNextContentPages({
        presetWhere,
        filmSimWhere,
        search,
        sort,
        isLoading: isLoadingMore,
        presets: presetQuery.data?.listPresets,
        filmSims: filmSimQuery.data?.listFilmSims,
        fetchMorePresets: presetQuery.fetchMore,
        fetchMoreFilmSims: filmSimQuery.fetchMore,
      }),
    [
      presetWhere,
      filmSimWhere,
      search,
      sort,
      presetQuery.data?.listPresets,
      presetQuery.fetchMore,
      filmSimQuery.data?.listFilmSims,
      filmSimQuery.fetchMore,
      isLoadingMore,
    ]
  );
  const initialLoading =
    (loadPresets && presetQuery.loading && !presetQuery.data) ||
    (loadFilmSims && filmSimQuery.loading && !filmSimQuery.data);
  const hasMore =
    !hasCustomData &&
    Boolean(
      presetQuery.data?.listPresets.hasNextPage ||
      filmSimQuery.data?.listFilmSims.hasNextPage
    );
  const error = presetQuery.error ?? filmSimQuery.error;
  useWallScrollRestoration(content.length > 0 && !initialLoading);
  const renderBreak = useWallBreaks(content, editorial && !hasCustomData);

  if (error && !content.length) {
    return (
      <Alert severity="error" sx={{ my: 2 }}>
        {getErrorMessage(error)}
      </Alert>
    );
  }

  if (!content.length && !initialLoading) {
    // Not an error: nothing matched. Say so plainly and offer the way out.
    return (
      <Box sx={{ textAlign: "center", py: 8, px: 2 }}>
        <Typography variant="h6" component="p" gutterBottom>
          Nothing matches
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {onClearFilters
            ? "Try a different search, or clear the filters to see everything."
            : "There's nothing here yet."}
        </Typography>
        {onClearFilters && (
          <Button variant="outlined" onClick={onClearFilters} sx={{ mt: 3 }}>
            Clear filters
          </Button>
        )}
      </Box>
    );
  }

  if (initialLoading && !content.length) {
    return <GridSkeleton />;
  }

  return (
    // overflowX "clip" rather than "hidden": hidden would make this box a
    // scroll container and stop the bottom fade from sticking.
    <Box sx={{ width: "100%", maxWidth: "100vw", overflowX: "clip" }}>
      <StaggeredGrid
        // Remount on a sort change as well as a content-type change, so the
        // grid's stagger and shuffle state does not carry over from the
        // previous ordering.
        key={`grid-${contentType}-${sort}`}
        loading={initialLoading}
        onLoadMore={loadMore}
        hasMore={hasMore}
        isLoading={isLoadingMore}
        randomizeOrder={randomizeOrder}
        itemAspects={content.map(aspectOf)}
        renderBreak={renderBreak}
        footer={
          hasCustomData ? undefined : (
            <WallEnd
              search={search}
              tags={nextTags(content, activeTagNames)}
              onShuffle={randomizeOrder ? triggerShuffle : undefined}
            />
          )
        }
      >
        {content.map(renderContentItem)}
      </StaggeredGrid>
      <ScrollFade />
    </Box>
  );

  function renderContentItem(item: (typeof content)[number]) {
    const key = `${item.type}-${item.data.id ?? item.data.slug ?? item.data.title}`;
    return <ContentGridItem key={key} item={item} renderItem={renderItem} />;
  }
};

export default ContentGridLoader;
