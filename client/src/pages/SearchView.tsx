import React, { useState, useEffect, useMemo, useRef } from "react";
import { Box, Chip, Container, InputBase, Divider } from "@mui/material";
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
import ContentTypeToggle from "../components/ui/ContentTypeToggle";
import SortControl, {
  FILTER_CONTROL_HEIGHT,
} from "../components/ui/SortControl";
import ContentGridLoader from "../components/ui/ContentGridLoader";
import TagsList from "../components/ui/TagsList";
import { useContentType } from "../context/ContentTypeFilter";
import { useTags } from "../context/TagContext";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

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
    sensorKey: cameraSensorKey,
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

  // The user's own body narrows film sims to their sensor generation, unless
  // they've asked to see everything or pinned a generation explicitly via the
  // URL — an explicit choice always beats the implicit one.
  const personalSensorKey =
    ENV_CONFIG.ENABLE_CAMERA_FILTER &&
    !showAllGenerations &&
    !activeSensorKey &&
    cameraSensorKey
      ? cameraSensorKey
      : null;
  const effectiveSensorKey = activeSensorKey ?? personalSensorKey;

  // Memoised so the query variables keep their identity across renders and
  // Apollo doesn't treat every render as a new cache entry.
  const presetWhere = useMemo(
    () => (activeTagId ? { tagId: activeTagId } : undefined),
    [activeTagId]
  );
  const filmSimWhere = useMemo(
    () =>
      activeTagId || effectiveSensorKey
        ? {
            ...(activeTagId ? { tagId: activeTagId } : {}),
            ...(effectiveSensorKey ? { sensorKey: effectiveSensorKey } : {}),
          }
        : undefined,
    [activeTagId, effectiveSensorKey]
  );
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

  const hasFilters =
    !!search || !!activeTagId || !!activeSensorKey || !!personalSensorKey;

  // Back to everything: search text, tag, sensor and the camera filter.
  const handleClearFilters = () => {
    setKeyword("");
    setActiveTagId(null);
    if (personalSensorKey) setShowAllGenerations(true);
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
    <Container maxWidth="xl" sx={{ py: 4, mb: 20 }}>
      <InputBase
        placeholder="Search presets, film sims, tags…"
        inputProps={{ "aria-label": "Search presets, film sims and tags" }}
        autoFocus={focusSearch}
        // Remount when asked to focus again, e.g. a second click on search.
        key={focusSearch ? "focus" : "idle"}
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        fullWidth
        sx={{
          px: 2,
          py: 1,
          borderRadius: 2,
          backgroundColor: "action.hover",
          color: "white",
          mb: 2,
        }}
      />

      <Box sx={{ mb: 2 }}>
        <TagsList
          tags={tags}
          activeTagId={activeTagId}
          onTagClick={handleTagClick}
          onClear={handleClear}
          isLoading={tagsLoading}
        />
      </Box>

      {activeSensor ? (
        activeSensorInfo ? (
          <SensorProfileCard
            sensor={activeSensorInfo}
            filmSimCount={sensorFilmSimCount}
          />
        ) : (
          // Sensor value not in the canonical list (hand-edited URL) — plain
          // filter chip without profile details.
          <Chip
            label={`Film sims for ${activeSensor}`}
            color="secondary"
            onDelete={clearSensor}
          />
        )
      ) : likeTitle ? (
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Chip
            icon={<AutoAwesomeMosaicOutlinedIcon fontSize="small" />}
            label={`More like ${likeTitle}`}
            onDelete={clearLike}
            sx={{ fontWeight: 600, px: 0.5, height: 36, borderRadius: 18 }}
          />
        </Box>
      ) : (
        <ContentTypeToggle />
      )}

      {/*
        One row: the camera toggle on the left, sort on the right. Sort sits
        outside the sensor conditional above so it survives sensor mode, where
        the grid still lists film sims that need ordering.
      */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          mt: 2,
        }}
      >
        {!activeSensor && camera && ENV_CONFIG.ENABLE_CAMERA_FILTER ? (
          // Never narrow the results silently: filled with a tick while it
          // filters, outlined when it doesn't.
          <Tooltip
            title={
              showAllGenerations
                ? `Only show film sims that fit your ${camera.name}`
                : `Showing film sims that fit your ${camera.name}. Click to show all.`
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
              label={`Fits my ${camera.name}`}
              aria-label={`Only show film sims that fit your ${camera.name}`}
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

      <Divider sx={{ my: 2 }} />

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
