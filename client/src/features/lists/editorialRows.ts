import type { ListCoverSize } from "@/features/lists/components/ListCover";

export interface EditorialRow<T> {
  size: ListCoverSize;
  items: T[];
}

/** The repeating rhythm: a spread, then a pair, then a trio. */
const PATTERN = [1, 2, 3] as const;
const SIZE_BY_COUNT: Record<number, ListCoverSize> = {
  1: "spread",
  2: "pair",
  3: "trio",
};

/**
 * Sets covers out like a magazine rather than a uniform grid: one full-width
 * spread, then a pair, then a trio, over and over. Covers keep their order,
 * so a chosen sort still reads top to bottom; given `photoCount`, each spread
 * instead goes to the remaining cover with the most photos. A short tail
 * takes the size of however many are left.
 */
export function editorialRows<T>(
  items: T[],
  photoCount?: (item: T) => number
): EditorialRow<T>[] {
  const remaining = [...items];
  const rows: EditorialRow<T>[] = [];
  let turn = 0;
  while (remaining.length > 0) {
    const n = Math.min(PATTERN[turn % PATTERN.length], remaining.length);
    let taken: T[];
    if (n === 1 && photoCount) {
      let best = 0;
      remaining.forEach((item, idx) => {
        if (photoCount(item) > photoCount(remaining[best])) best = idx;
      });
      taken = remaining.splice(best, 1);
    } else {
      taken = remaining.splice(0, n);
    }
    rows.push({ size: SIZE_BY_COUNT[n], items: taken });
    turn += 1;
  }
  return rows;
}
