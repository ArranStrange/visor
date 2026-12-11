import type { FilmSimSummary, PresetSummary } from "@/types/graphql";

const ITEM_NAMES_SHOWN = 3;

/** "Golden Hour, Warm Cinematic, Berlin Chrome +2" */
export const itemsLine = (
  presets: PresetSummary[],
  filmSims: FilmSimSummary[],
  total?: number
) => {
  const names = [
    ...(presets || []).map((p) => p.title),
    ...(filmSims || []).map((f) => f.name),
  ].filter(Boolean);
  if (names.length === 0) return "";
  const count = Math.max(total ?? names.length, names.length);
  const rest = count - Math.min(names.length, ITEM_NAMES_SHOWN);
  return (
    names.slice(0, ITEM_NAMES_SHOWN).join(", ") + (rest > 0 ? ` +${rest}` : "")
  );
};
