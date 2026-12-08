import React from "react";
import { useMediaQuery } from "@mui/material";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";

/** The photos and timing behind a list's filmstrip cover (ListFilmstrip). */

const INTERVAL = 6000;

/** The most photos a strip shows; the cover cycles through the same set. */
export const STRIP_MAX = 8;

type Urlish = { url?: string | null } | null | undefined;
const urls = (images?: Urlish[] | null) =>
  (images ?? []).map((i) => i?.url).filter((u): u is string => Boolean(u));

interface ListItems {
  presets?: Array<
    Parameters<typeof getPresetCoverUrl>[0] & { sampleImages?: Urlish[] | null }
  > | null;
  filmSims?: Array<{ sampleImages?: Urlish[] | null }> | null;
}

/**
 * Every photo in a list: first one per item (so the opening photos cover
 * the whole list), then the rest of each item's samples.
 */
export const listPhotos = (list: ListItems): string[] => {
  const perItem: string[][] = [
    ...(list.presets ?? []).map((p) =>
      [getPresetCoverUrl(p), ...urls(p.sampleImages)].filter(
        (u): u is string => Boolean(u)
      )
    ),
    ...(list.filmSims ?? []).map((f) => urls(f.sampleImages)),
  ].filter((photos) => photos.length > 0);
  const ordered = [
    ...perItem.map((photos) => photos[0]),
    ...perItem.flatMap((photos) => photos.slice(1)),
  ];
  return [...new Set(ordered)];
};

/**
 * Steps through `count` slides on a timer, unless motion is reduced. The
 * timer restarts on every change, so a photo picked from the strip gets its
 * full turn.
 */
export const useListSlide = (count: number) => {
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [slide, setSlide] = React.useState(0);
  React.useEffect(() => {
    if (count < 2 || reduce) return;
    const timer = setTimeout(() => setSlide((s) => (s + 1) % count), INTERVAL);
    return () => clearTimeout(timer);
  }, [count, reduce, slide]);
  return { slide, setSlide, reduce };
};

