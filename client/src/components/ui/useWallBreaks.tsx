import { useMemo } from "react";
import { useQuery } from "@apollo/client";
import {
  GET_FEATURED_ITEMS,
  type GetFeaturedItemsQueryData,
} from "@/graphql/featured";
import { BROWSE_USER_LISTS } from "@/features/lists/graphql/lists";
import { listPhotos } from "@/features/lists/hooks/useListFilmstrip";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import type { GridContentItem } from "./content-grid-data";
import WallBreak, { type Break } from "./WallBreak";

// Full-width breaks set into the wall every couple of dozen cards, so it
// reads like a magazine rather than one endless run of tiles: a featured
// look shown big, a list, or a creator. They rotate, and none repeats.

interface BrowseListsData {
  browseUserLists?: {
    lists: Array<
      Parameters<typeof listPhotos>[0] & {
        id: string;
        name: string;
        description?: string | null;
        owner?: { username: string; avatar?: string | null } | null;
      }
    >;
  } | null;
}

/**
 * The breaks for this wall, in the order they should appear. Featured
 * looks and lists come from the server; creators come from the cards
 * already on the wall.
 */
export function useWallBreaks(content: GridContentItem[], enabled: boolean) {
  const featured = useQuery<GetFeaturedItemsQueryData>(GET_FEATURED_ITEMS, {
    skip: !enabled,
  });
  const lists = useQuery<BrowseListsData>(BROWSE_USER_LISTS, {
    variables: { page: 1, limit: 12 },
    skip: !enabled,
  });

  const features = useMemo<Break[]>(() => {
    const data = featured.data;
    const presets = (data?.featuredPreset?.presets ?? []).map((p) => ({
      kind: "feature" as const,
      key: `preset-${p.id}`,
      label: "Featured preset",
      title: p.title,
      description: p.description ?? undefined,
      photo: getPresetCoverUrl(p) ?? "",
      href: `/preset/${p.slug}`,
      creator: p.creator,
    }));
    const sims = (data?.featuredFilmSim?.filmSims ?? []).map((f) => ({
      kind: "feature" as const,
      key: `film-${f.id}`,
      label: "Featured film sim",
      title: f.name,
      description: f.description ?? undefined,
      photo: f.sampleImages?.[0]?.url ?? "",
      href: `/filmsim/${f.slug}`,
      creator: f.creator,
    }));
    return interleave([sims, presets]).filter((b) => b.photo);
  }, [featured.data]);

  const listBreaks = useMemo<Break[]>(
    () =>
      (lists.data?.browseUserLists?.lists ?? [])
        .map((l) => ({
          kind: "list" as const,
          key: `list-${l.id}`,
          name: l.name,
          description: l.description,
          count: (l.presets?.length ?? 0) + (l.filmSims?.length ?? 0),
          photos: listPhotos(l),
          href: `/list/${l.id}`,
          owner: l.owner ?? undefined,
        }))
        // A list needs a few photos to carry a spread.
        .filter((l) => l.photos.length >= 4),
    [lists.data]
  );

  const creators = useMemo<Break[]>(() => {
    const byCreator = new Map<
      string,
      { username: string; avatar?: string | null; photos: string[] }
    >();
    for (const { type, data } of content) {
      const creator = data.creator;
      if (type === "buymeacoffee" || !creator?.id) continue;
      const photo =
        type === "film"
          ? data.thumbnail
          : getPresetCoverUrl({
              thumbnail: data.thumbnail,
              afterImage: data.afterImage as { url?: string | null } | null,
            });
      const entry = byCreator.get(creator.id) ?? {
        username: creator.username,
        avatar: creator.avatar,
        photos: [],
      };
      if (photo) entry.photos.push(photo);
      byCreator.set(creator.id, entry);
    }
    return [...byCreator.entries()]
      .filter(([, c]) => c.photos.length >= 3)
      .sort((a, b) => b[1].photos.length - a[1].photos.length)
      .map(([id, c]) => ({
        kind: "creator" as const,
        key: `creator-${id}`,
        username: c.username,
        avatar: c.avatar,
        count: c.photos.length,
        photos: c.photos,
        href: `/profile/${id}`,
      }));
  }, [content]);

  const sequence = useMemo(
    () => interleave([features, listBreaks, creators]),
    [features, listBreaks, creators]
  );

  return useMemo(
    () =>
      enabled && sequence.length
        ? (index: number) => {
            const item = sequence[index];
            return item ? <WallBreak item={item} /> : null;
          }
        : undefined,
    [enabled, sequence]
  );
}

function interleave<T>(pools: T[][]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...pools.map((p) => p.length));
  for (let i = 0; i < longest; i += 1) {
    for (const pool of pools) if (pool[i]) out.push(pool[i]);
  }
  return out;
}
