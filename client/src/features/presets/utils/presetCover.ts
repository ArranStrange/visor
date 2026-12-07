type ImageRef = string | { url?: string | null } | null | undefined;

const urlOf = (image: ImageRef): string | undefined => {
  if (!image) return undefined;
  if (typeof image === "string") return image || undefined;
  return image.url || undefined;
};

/**
 * The photo a preset shows on cards, lists and share previews: the cover its
 * creator chose (stored as `thumbnail`), else the after image.
 */
export const getPresetCoverUrl = (preset: {
  thumbnail?: string | null;
  afterImage?: ImageRef;
}): string | undefined => preset.thumbnail || urlOf(preset.afterImage);

/**
 * True when the creator picked a cover other than the after image. Cards then
 * show that photo on its own instead of the before/after comparison.
 */
export const hasCustomPresetCover = (preset: {
  thumbnail?: string | null;
  afterImage?: ImageRef;
}): boolean =>
  !!preset.thumbnail && preset.thumbnail !== urlOf(preset.afterImage);
