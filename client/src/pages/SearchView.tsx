import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  alpha,
  Badge,
  Box,
  Chip,
  Container,
  IconButton,
  InputBase,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import CheckIcon from "@mui/icons-material/Check";
import AutoAwesomeMosaicOutlinedIcon from "@mui/icons-material/AutoAwesomeMosaicOutlined";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import Tooltip from "@mui/material/Tooltip";
import { useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import { getSensorByLabel } from "@/features/film-sims/utils/fujifilmSensors";
import {
  GET_ALL_FILMSIMS,
  type ListFilmSimsQueryData,
  type ListFilmSimsQueryVariables,
} from "@/features/film-sims/graphql/filmSims";
import SensorProfileCard from "@/features/film-sims/components/SensorProfileCard";
import { ENV_CONFIG } from "@/config/environment";
import { useCamera } from "@/context/CameraContext";

import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useScrollDirection } from "../hooks/useScrollDirection";
import ContentTypeToggle from "../components/ui/ContentTypeToggle";
import SortControl, {
  FILTER_CONTROL_HEIGHT,
} from "../components/ui/SortControl";
import ContentGridLoader from "../components/ui/ContentGridLoader";
import TagsList from "../components/ui/TagsList";
import { useContentType } from "../context/ContentTypeFilter";
import { useTags } from "../context/TagContext";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

// The frosted strip shared by the search row and the floating filters.
const frostedBar = {
  px: { xs: 2, sm: 3 },
  bgcolor: (theme: Theme) => alpha(theme.palette.background.default, 0.86),
  backdropFilter: "blur(14px) saturate(1.2)",
} as const;

const SearchView: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  // The header's search button asks for the field to be ready to type in.
  const focusSearch = !!(
    useLocation().state as { focusSearch?: boolean } | null
  )?.focusSearch;
  const [keyword, setKeyword] = useState("");
  const [activeTagId, setActiveTagId] = useState<string | null>(null);
  const { contentType } = useContentType();
  // The input stays bound to `keyword` so typing never feels laggy; only the
  // query trails it. Search is server-side, so an undebounced value would mean
  // a round trip (and a new cache entry) per keystroke.
  const search = useDebouncedValue(keyword).trim() || undefined;
  const { tags, loading: tagsLoading, searchTags } = useTags();
  const tagParamForTitle = searchParams.get("tag");
  useDocumentMeta({
    title: search
      ? `Search: ${search}`
      : tagParamForTitle
        ? `${tagParamForTitle} presets and film sims`
        : "Browse presets and film sims",
  });
  const {
    camera,
    cameras,
    sensorKeys: cameraSensorKeys,
    showAllGenerations,
    setShowAllGenerations,
  } = useCamera();

  // Sensor filter (film sims only) — set by clicking a sensor chip on a
  // film sim detail page, e.g. /search?sensor=X-Trans III
  const sensorParam = searchParams.get("sensor");
  const activeSensorInfo = sensorParam ? getSensorByLabel(sensorParam) : null;
  const activeSensor = sensorParam
    ? (activeSensorInfo?.label ?? sensorParam)
    : null;
  // The URL carries the display label; the server filters on the slug. An
  // unrecognised label is forwarded as-is so the server rejects it visibly
  // rather than quietly returning every film sim.
  const activeSensorKey = sensorParam
    ? (activeSensorInfo?.key ?? sensorParam)
    : null;

  // The filter drawer in the sticky bar: open near the top and whenever you
  // scroll back up, folded while you scroll down the wall. The Filters
  // button pins it either way until the scroll direction next changes.
  const scrollDirection = useScrollDirection();
  // The header slides away as you scroll down (with the same thresholds as
  // this) and the bar takes its place at the top, so nothing shows through.
  const headerHidden = useScrollDirection(10, 5) === "down";
  const [filtersPinned, setFiltersPinnedState] = useState<boolean | null>(null);
  const [pinnedAt, setPinnedAt] = useState(scrollDirection);
  if (filtersPinned !== null && pinnedAt !== scrollDirection) {
    setFiltersPinnedState(null);
    setPinnedAt(scrollDirection);
  }
  const setFiltersPinned = (open: boolean) => {
    setFiltersPinnedState(open);
    setPinnedAt(scrollDirection);
  };
  const filtersOpen = filtersPinned ?? scrollDirection === "up";
  // The full prompt doesn't fit the search pill on a phone.
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));

  // The floating filters panel's height, reserved beneath the bar.
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const observer = new ResizeObserver(() =>
      setPanelHeight(panel.offsetHeight)
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  // "More like this" from a card: the wall rebuilt around one look's tag
  // and type, named in a chip. It lives in the URL, so back returns to the
  // wall you came from (at the spot you left).
  const likeTitle = searchParams.get("like");
  const likeKindParam = searchParams.get("kind");
  const likeKind =
    likeTitle && (likeKindParam === "presets" || likeKindParam === "films")
      ? likeKindParam
      : null;
  const clearLike = () => {
    const params = new URLSearchParams(searchParams);
    ["like", "kind", "tag"].forEach((key) => params.delete(key));
    setSearchParams(params);
  };

  const clearSensor = () => {
    searchParams.delete("sensor");
    setSearchParams(searchParams);
  };

  // The user's own bodies narrow film sims to their sensor generations
  // (any of them), unless they've asked to see everything or pinned a
  // generation explicitly via the URL — an explicit choice always beats the
  // implicit one. Sorted and joined so the query keeps one identity for the
  // same set of generations.
  const personalSensors =
    ENV_CONFIG.ENABLE_CAMERA_FILTER &&
    !showAllGenerations &&
    !activeSensorKey &&
    cameraSensorKeys.length
      ? [...cameraSensorKeys].sort().join(",")
      : null;
  const effectiveSensors = activeSensorKey ?? personalSensors;
  // Films for the user's cameras, named for the filter chip.
  const cameraNames =
    cameras.length > 2
      ? `${cameras[0].name} +${cameras.length - 1}`
      : cameras.map((body) => body.name).join(" & ");

  // Memoised so the query variables keep their identity across renders and
  // Apollo doesn't treat every render as a new cache entry.
  const presetWhere = useMemo(
    () => (activeTagId ? { tagId: activeTagId } : undefined),
    [activeTagId]
  );
  const filmSimWhere = useMemo(() => {
    if (!activeTagId && !effectiveSensors) return undefined;
    // One generation keeps the single-key filter (and its cache entries);
    // several, from several cameras, match any of them.
    const sensors = effectiveSensors?.split(",") ?? [];
    return {
      ...(activeTagId ? { tagId: activeTagId } : {}),
      ...(sensors.length === 1 ? { sensorKey: sensors[0] } : {}),
      ...(sensors.length > 1 ? { sensorKeys: sensors } : {}),
    };
  }, [activeTagId, effectiveSensors]);
  const sensorCountWhere = useMemo(
    () => (activeSensorKey ? { sensorKey: activeSensorKey } : undefined),
    [activeSensorKey]
  );

  // Lightweight count for the sensor profile card header.
  const { data: sensorCountData } = useQuery<
    ListFilmSimsQueryData,
    ListFilmSimsQueryVariables
  >(GET_ALL_FILMSIMS, {
    variables: { page: 1, limit: 1, where: sensorCountWhere },
    skip: !activeSensorKey,
  });
  const sensorFilmSimCount: number | null =
    sensorCountData?.listFilmSims?.totalCount ?? null;

  // Fetch all tags on mount
  useEffect(() => {
    searchTags();
  }, [searchTags]);

  // The URL is the source of truth for the tag and the search text, so the
  // filters on screen always match it: following a link to /search (the
  // header's search button) clears them, and back/forward restore them.
  // `writtenQuery` is the last search text this page put in the URL, so a
  // URL change we caused never overwrites letters typed since.
  const writtenQuery = useRef<string | null>(null);
  useEffect(() => {
    const qParam = searchParams.get("q") ?? "";
    if (qParam !== writtenQuery.current) {
      writtenQuery.current = qParam;
      setKeyword(qParam);
    }

    const tagParam = searchParams.get("tag");
    if (!tagParam) {
      setActiveTagId(null);
    } else if (tags.length) {
      const tag = tags.find(
        (t) => t.displayName.toLowerCase() === tagParam.toLowerCase()
      );
      setActiveTagId(tag ? tag.id : null);
    }
  }, [searchParams, tags]);

  // Mirror the (debounced) search text into the URL without adding history.
  useEffect(() => {
    const next = search ?? "";
    if (next === (searchParams.get("q") ?? "")) return;
    writtenQuery.current = next;
    const params = new URLSearchParams(searchParams);
    if (next) params.set("q", next);
    else params.delete("q");
    setSearchParams(params, { replace: true });
    // Only the search text drives this; searchParams is read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // "all": drop the tag but keep what was typed and any sensor filter.
  const handleClear = () => {
    setActiveTagId(null);
    const params = new URLSearchParams(searchParams);
    // Picking a different tag leaves "More like this" behind.
    ["tag", "like", "kind"].forEach((key) => params.delete(key));
    setSearchParams(params);
  };

  const activeFilterCount = (activeTagId ? 1 : 0) + (personalSensors ? 1 : 0);

  const hasFilters =
    !!search || !!activeTagId || !!activeSensorKey || !!personalSensors;

  // Back to everything: search text, tag, sensor and the camera filter.
  const handleClearFilters = () => {
    setKeyword("");
    setActiveTagId(null);
    if (personalSensors) setShowAllGenerations(true);
    writtenQuery.current = "";
    const params = new URLSearchParams(searchParams);
    ["q", "tag", "sensor", "like", "kind"].forEach((key) => params.delete(key));
    setSearchParams(params);
  };

  const handleTagClick = (tagId: string, tagDisplayName: string) => {
    const newActiveTagId = activeTagId === tagId ? null : tagId;
    setActiveTagId(newActiveTagId);

    const params = new URLSearchParams(searchParams);
    params.delete("like");
    params.delete("kind");
    if (newActiveTagId) params.set("tag", tagDisplayName);
    else params.delete("tag");
    setSearchParams(params);
  };

  return (
    <Container maxWidth="xl" sx={{ pt: { xs: 2, md: 3 }, pb: 4, mb: 20 }}>
      {activeSensor && (
        <Box sx={{ mb: 2 }}>
          {activeSensorInfo ? (
            <SensorProfileCard
              sensor={activeSensorInfo}
              filmSimCount={sensorFilmSimCount}
            />
          ) : (
            // Sensor value not in the canonical list (hand-edited URL): a
            // plain filter chip without profile details.
            <Chip
              label={`Film sims for ${activeSensor}`}
              color="secondary"
              onDelete={clearSensor}
            />
          )}
        </Box>
      )}

      {/*
        One slim bar that sticks under the header: search and the type
        toggle always, the tags, camera filter and sort beneath. Those fold
        away as you scroll down the wall and come back as you scroll up (or
        from the Filters button), so changing a filter never means a trip
        back to the top.
      */}
      <Box
        component="section"
        aria-label="Search and filters"
        sx={{
          position: "sticky",
          top: headerHidden ? 0 : { xs: 56, sm: 64 },
          transition: "top 0.2s ease-in-out",
          zIndex: 10,
          mx: { xs: -2, sm: -3 },
        }}
      >
        <Box
          sx={{
            ...frostedBar,
            pt: 1.5,
            pb: 1.5,
            borderBottom: 1,
            // The open panel carries the bottom line instead.
            borderColor: filtersOpen ? "transparent" : "divider",
            transition: "border-color 0.2s ease",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <InputBase
              placeholder={
                isPhone ? "Search" : "Search presets, film sims, tags…"
              }
              inputProps={{
                "aria-label": "Search presets, film sims and tags",
              }}
              autoFocus={focusSearch}
              // Remount when asked to focus again, e.g. a second click on search.
              key={focusSearch ? "focus" : "idle"}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              startAdornment={
                <SearchIcon
                  fontSize="small"
                  sx={{ color: "text.secondary", mr: 1, flexShrink: 0 }}
                />
              }
              sx={{
                flex: 1,
                minWidth: 0,
                height: 44,
                px: 2,
                borderRadius: 99,
                backgroundColor: "action.hover",
                color: "text.primary",
              }}
            />
            {likeTitle ? (
              <Chip
                icon={<AutoAwesomeMosaicOutlinedIcon fontSize="small" />}
                label={`More like ${likeTitle}`}
                onDelete={clearLike}
                sx={{
                  fontWeight: 600,
                  height: 40,
                  borderRadius: 20,
                  maxWidth: { xs: 170, sm: 320 },
                }}
              />
            ) : (
              !activeSensor && <ContentTypeToggle compact />
            )}
            <Tooltip title={filtersOpen ? "Hide filters" : "Show filters"}>
              <IconButton
                aria-label={filtersOpen ? "Hide filters" : "Show filters"}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersPinned(!filtersOpen)}
                sx={{
                  width: 40,
                  height: 40,
                  border: 1,
                  borderColor: "divider",
                  flexShrink: 0,
                }}
              >
                <Badge
                  color="primary"
                  variant="dot"
                  invisible={filtersOpen || activeFilterCount === 0}
                >
                  <TuneRoundedIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/*
          The filters float over the wall rather than sitting in the page,
          so folding them away never moves the content. When they pushed the
          wall up and down, the browser corrected the scroll position by the
          same amount, which read as a scroll the other way and folded them
          straight back: on phones the bar jumped about on every scroll up.
        */}
        <Box
          ref={panelRef}
          sx={{
            ...frostedBar,
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            pb: 1.5,
            borderBottom: 1,
            borderColor: "divider",
            opacity: filtersOpen ? 1 : 0,
            visibility: filtersOpen ? "visible" : "hidden",
            transform: filtersOpen ? "none" : "translateY(-8px)",
            transition: filtersOpen
              ? "opacity 0.2s ease, transform 0.2s ease"
              : "opacity 0.15s ease, transform 0.15s ease, visibility 0s 0.15s",
          }}
        >
          <Box>
            <TagsList
              tags={tags}
              activeTagId={activeTagId}
              onTagClick={handleTagClick}
              onClear={handleClear}
              isLoading={tagsLoading}
            />
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
                mt: 1.5,
              }}
            >
              {!activeSensor && camera && ENV_CONFIG.ENABLE_CAMERA_FILTER ? (
                // Never narrow the results silently: filled with a tick while it
                // filters, outlined when it doesn't.
                <Tooltip
                  title={
                    showAllGenerations
                      ? `Only show film sims that fit your ${cameraNames}`
                      : `Showing film sims that fit your ${cameraNames}. Click to show all.`
                  }
                >
                  <Chip
                    variant={showAllGenerations ? "outlined" : "filled"}
                    color={showAllGenerations ? "default" : "primary"}
                    icon={
                      showAllGenerations ? (
                        <CameraAltOutlinedIcon fontSize="small" />
                      ) : (
                        <CheckIcon fontSize="small" />
                      )
                    }
                    label={`Fits my ${cameraNames}`}
                    aria-label={`Only show film sims that fit your ${cameraNames}`}
                    aria-pressed={!showAllGenerations}
                    onClick={() => setShowAllGenerations(!showAllGenerations)}
                    sx={{
                      height: FILTER_CONTROL_HEIGHT,
                      borderRadius: FILTER_CONTROL_HEIGHT / 2,
                      px: 0.75,
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      minWidth: 0,
                      transition:
                        "background-color .15s ease, border-color .15s ease",
                      "& .MuiChip-icon": { ml: 0.5 },
                      ...(showAllGenerations && {
                        borderColor: "divider",
                        color: "text.secondary",
                      }),
                    }}
                  />
                </Tooltip>
              ) : (
                <Box />
              )}
              <SortControl />
            </Box>
          </Box>
        </Box>
      </Box>
      {/* Keeps the open panel off the first row at the top of the page. */}
      <Box aria-hidden sx={{ height: panelHeight, mb: 2 }} />

      <ContentGridLoader
        contentType={activeSensor ? "films" : (likeKind ?? contentType)}
        search={search}
        presetWhere={presetWhere}
        filmSimWhere={filmSimWhere}
        onClearFilters={hasFilters ? handleClearFilters : undefined}
        // Magazine breaks for browsing; a search or "more like this" is
        // after results, so it gets the plain wall.
        editorial={!search && !likeTitle && !activeSensor}
      />
    </Container>
  );
};

export default SearchView;
