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
