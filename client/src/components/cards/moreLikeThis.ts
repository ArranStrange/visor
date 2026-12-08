/** The search wall rebuilt around a look: its first tag and its type. */
export const moreLikeThisHref = (
  title: string,
  kind: "presets" | "films",
  tags?: { displayName: string }[] | null
): string | undefined => {
  const tag = tags?.find((t) => t?.displayName)?.displayName;
  if (!tag) return undefined;
  const params = new URLSearchParams({ like: title, kind, tag });
  return `/search?${params.toString()}`;
};
