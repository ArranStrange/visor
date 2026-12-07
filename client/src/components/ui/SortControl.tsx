import React from "react";
import { Box, MenuItem, TextField } from "@mui/material";
import type { ContentSort } from "@/types/graphql";
import { useContentType } from "../../context/ContentTypeFilter";

/**
 * Ordering for the discovery grid.
 *
 * "Popular" rather than "Trending" on purpose: the score behind it has no time
 * decay, so a label promising recency would describe an algorithm the server
 * does not implement.
 *
 * Rendered separately from ContentTypeToggle so it can survive sensor mode,
 * where SearchView replaces the content-type toggle with the sensor profile
 * card but still lists film sims that need ordering.
 */
const SORT_OPTIONS: ReadonlyArray<{ value: ContentSort; label: string }> = [
  { value: "NEWEST", label: "Newest" },
  { value: "POPULAR", label: "Popular" },
  { value: "MOST_DOWNLOADED", label: "Most downloaded" },
  { value: "MOST_SAVED", label: "Most saved" },
];

// Shown as the selected order while the grid is shuffled, so the control
// never claims "Newest" for a random order.
const SHUFFLED = "SHUFFLED";

const SortControl: React.FC = () => {
  const { sort, setSort, randomizeOrder, setRandomizeOrder } = useContentType();

  return (
    <Box display="flex" justifyContent="center" mt={2} mb={2}>
      <TextField
        select
        size="small"
        label="Sort"
        value={randomizeOrder ? SHUFFLED : sort}
        onChange={(event) => {
          const next = event.target.value;
          if (next === SHUFFLED) setRandomizeOrder(true);
          else setSort(next as ContentSort);
        }}
        // Choosing an order turns shuffle off in the context, so the two
        // cannot both claim to be ordering the grid.
        sx={{ minWidth: 200 }}
        slotProps={{ htmlInput: { "aria-label": "Sort content" } }}
      >
        <MenuItem value={SHUFFLED}>Shuffled</MenuItem>
        {SORT_OPTIONS.map(({ value, label }) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
};

export default SortControl;
