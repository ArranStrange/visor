import React from "react";
import { InputAdornment, MenuItem, TextField } from "@mui/material";
import SortIcon from "@mui/icons-material/Sort";
import type { ContentSort } from "@/types/graphql";
import { useShuffle } from "../../context/ShuffleContext";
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

/** Height shared with the controls that sit on the same row. */
export const FILTER_CONTROL_HEIGHT = 36;

const SortControl: React.FC = () => {
  const { sort, setSort, randomizeOrder, setRandomizeOrder } = useContentType();
  const { triggerShuffle } = useShuffle();

  return (
    <TextField
      select
      size="small"
      value={randomizeOrder ? SHUFFLED : sort}
      onChange={(event) => {
        const next = event.target.value;
        if (next === SHUFFLED) {
          setRandomizeOrder(true);
          triggerShuffle();
        } else setSort(next as ContentSort);
      }}
      // Choosing an order turns shuffle off in the context, so the two
      // cannot both claim to be ordering the grid.
      sx={{
        flexShrink: 0,
        "& .MuiOutlinedInput-root": {
          height: FILTER_CONTROL_HEIGHT,
          borderRadius: FILTER_CONTROL_HEIGHT / 2,
          fontSize: "0.875rem",
          pl: 1.25,
        },
      }}
      slotProps={{
        htmlInput: { "aria-label": "Sort content" },
        input: {
          startAdornment: (
            <InputAdornment position="start" sx={{ mr: 0.5 }}>
              <SortIcon fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
    >
      <MenuItem value={SHUFFLED}>Shuffled</MenuItem>
      {SORT_OPTIONS.map(({ value, label }) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
  );
};

export default SortControl;
