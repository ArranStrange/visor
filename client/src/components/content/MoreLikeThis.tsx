import React, { useMemo } from "react";
import { Box, Typography } from "@mui/material";
import { useQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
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
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "@/utils/cloudinary";
import { sectionTitleSx } from "./SampleImages";

interface MoreLikeThisProps {
  /** The item on this page, left out of the row. */
  excludeId: string;
  /** Its first tag, used to find related work. */
  tagId?: string;
}

interface Tile {
  id: string;
  href: string;
  title: string;
  kind: string;
  creator?: string;
  image?: string;
}

const LIMIT = 8;
const MAX_TILES = 8;

/**
 * The closing row of a preset or film sim page: related presets and film
 * sims (sharing its first tag, topped up with the newest) as large tiles, so
 * the page ends somewhere to go rather than in the comments.
 */
const MoreLikeThis: React.FC<MoreLikeThisProps> = ({ excludeId, tagId }) => {
  const navigate = useNavigate();
  const where = tagId ? { tagId } : undefined;

  const taggedPresets = useQuery<ListPresetsQueryData, ListPresetsQueryVariables>(
    GET_ALL_PRESETS,
    { variables: { page: 1, limit: LIMIT, where }, skip: !tagId }
  );
  const taggedFilmSims = useQuery<
    ListFilmSimsQueryData,
    ListFilmSimsQueryVariables
  >(GET_ALL_FILMSIMS, {
    variables: { page: 1, limit: LIMIT, where },
    skip: !tagId,
  });
  const newestPresets = useQuery<ListPresetsQueryData, ListPresetsQueryVariables>(
    GET_ALL_PRESETS,
    { variables: { page: 1, limit: LIMIT } }
  );
  const newestFilmSims = useQuery<
    ListFilmSimsQueryData,
    ListFilmSimsQueryVariables
  >(GET_ALL_FILMSIMS, { variables: { page: 1, limit: LIMIT } });

  const tiles = useMemo(() => {
    const presetTile = (
      p: NonNullable<ListPresetsQueryData["listPresets"]>["presets"][number]
    ): Tile => ({
      id: p.id,
      href: `/preset/${p.slug}`,
      title: p.title,
      kind: "Preset",
      creator: p.creator?.username,
      image: getPresetCoverUrl(p),
    });
    const filmSimTile = (
      f: NonNullable<ListFilmSimsQueryData["listFilmSims"]>["filmSims"][number]
    ): Tile => ({
      id: f.id,
      href: `/filmsim/${f.slug}`,
      title: f.name,
      kind: "Film sim",
      creator: f.creator?.username,
      image: f.sampleImages?.[0]?.url ?? undefined,
    });

    // Alternate presets and film sims so the row mixes both.
    const interleave = (a: Tile[], b: Tile[]) =>
      Array.from({ length: Math.max(a.length, b.length) }).flatMap((_, i) =>
        [a[i], b[i]].filter(Boolean)
      );

    const related = interleave(
      (taggedPresets.data?.listPresets?.presets ?? []).map(presetTile),
      (taggedFilmSims.data?.listFilmSims?.filmSims ?? []).map(filmSimTile)
    );
    const newest = interleave(
      (newestPresets.data?.listPresets?.presets ?? []).map(presetTile),
      (newestFilmSims.data?.listFilmSims?.filmSims ?? []).map(filmSimTile)
    );

    const seen = new Set([excludeId]);
    return [...related, ...newest]
      .filter((tile) => {
        if (!tile.image || seen.has(tile.id)) return false;
        seen.add(tile.id);
        return true;
      })
      .slice(0, MAX_TILES);
  }, [
    excludeId,
    taggedPresets.data,
    taggedFilmSims.data,
    newestPresets.data,
    newestFilmSims.data,
  ]);

  if (tiles.length === 0) return null;

  return (
    <Box component="section" sx={{ my: { xs: 6, md: 8 } }}>
      <Typography component="h2" sx={{ ...sectionTitleSx, mb: 2.5 }}>
        More like this
      </Typography>
      <Box
        role="list"
        sx={{
          display: "flex",
          gap: { xs: 1.5, md: 2 },
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          pb: 1,
        }}
      >
        {tiles.map((tile) => (
          <Box
            key={tile.id}
            role="listitem"
            sx={{
              flex: "0 0 auto",
              width: { xs: "62%", sm: "38%", md: "30%" },
              scrollSnapAlign: "start",
            }}
          >
            <Box
              component="a"
              href={tile.href}
              onClick={(e: React.MouseEvent) => {
                e.preventDefault();
                navigate(tile.href);
                window.scrollTo({ top: 0 });
              }}
              sx={{
                display: "block",
                color: "inherit",
                "&:hover img": { transform: "scale(1.04)" },
                "&:hover .tile-title": { textDecoration: "underline" },
              }}
            >
              <Box
                sx={{
                  aspectRatio: "4 / 5",
                  borderRadius: 1,
                  overflow: "hidden",
                  bgcolor: "surface.raised",
                }}
              >
                <img
                  src={optimizeImageUrl(tile.image, 600)}
                  srcSet={getResponsiveImageSrcSet(tile.image, [320, 480, 640, 960])}
                  sizes="(max-width: 600px) 62vw, (max-width: 900px) 38vw, 300px"
                  loading="lazy"
                  alt=""
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    transition: "transform .5s ease",
                  }}
                />
              </Box>
              <Typography
                className="tile-title"
                sx={{ mt: 1.25, fontWeight: 700, fontSize: "1.0625rem" }}
              >
                {tile.title}
              </Typography>
              <Typography
                sx={{ color: "text.secondary", fontSize: "0.8125rem" }}
              >
                {tile.kind}
                {tile.creator ? ` · by ${tile.creator}` : ""}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default MoreLikeThis;
