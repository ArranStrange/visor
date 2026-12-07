// Grid for list covers: one column on phones, two on tablets, three wide.
export const listCoverGridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0,1fr)",
    sm: "repeat(2, minmax(0,1fr))",
    lg: "repeat(3, minmax(0,1fr))",
  },
  columnGap: { xs: 2, md: 3 },
  rowGap: { xs: 4, md: 6 },
} as const;
