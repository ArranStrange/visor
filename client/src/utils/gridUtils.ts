// Column count from the grid's own width. Phones get two columns, and big
// screens get up to six, so the wall still reads as a wall on a wide monitor
// rather than four oversized tiles.
export const calculateColumnCount = (containerWidth: number): number => {
  if (containerWidth < 600) return 2;
  if (containerWidth < 900) return 3;
  if (containerWidth < 1150) return 4;
  if (containerWidth < 1450) return 5;
  return 6;
};

export const distributeItemsAcrossColumns = (
  itemIndices: number[],
  columnCount: number
): number[][] => {
  const columns: number[][] = Array.from({ length: columnCount }, () => []);

  itemIndices.forEach((itemIndex, index) => {
    const columnIndex = index % columnCount;
    columns[columnIndex].push(itemIndex);
  });

  return columns;
};

/**
 * Puts each item in whichever column is currently shortest, as Pinterest
 * does, so columns stay level instead of drifting apart. Heights are
 * estimates (each card's height as a multiple of its width), which is all
 * the cards need: they have fixed shapes.
 */
export const distributeByHeight = (
  itemIndices: number[],
  columnCount: number,
  aspectOf: (itemIndex: number) => number
): number[][] => {
  const columns: number[][] = Array.from({ length: columnCount }, () => []);
  const heights = new Array<number>(columnCount).fill(0);

  itemIndices.forEach((itemIndex) => {
    let shortest = 0;
    for (let c = 1; c < columnCount; c += 1) {
      // A small tolerance keeps the left-to-right reading order when
      // columns are close to level.
      if (heights[c] < heights[shortest] - 0.01) shortest = c;
    }
    columns[shortest].push(itemIndex);
    heights[shortest] += aspectOf(itemIndex);
  });

  return columns;
};
