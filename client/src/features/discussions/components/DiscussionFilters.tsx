import React from "react";
import { Box, InputBase, MenuItem, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { DiscussionFilters as DiscussionFiltersType } from "@/features/discussions/types/discussionFilters";
import { FILTER_CONTROL_HEIGHT } from "@/components/ui/SortControl";

interface DiscussionFiltersProps {
  filters: DiscussionFiltersType;
  onSearchChange: (value: string) => void;
  onTypeChange: (value: string) => void;
  onSortChange: (value: string) => void;
  loading: boolean;
  resultCount: number;
}

const TYPES: Array<[string, string]> = [
  ["all", "All topics"],
  ["PRESET", "Presets"],
  ["FILMSIM", "Film sims"],
  ["TECHNIQUE", "Technique"],
  ["EQUIPMENT", "Equipment"],
  ["LOCATION", "Locations"],
  ["TUTORIAL", "Tutorials"],
  ["REVIEW", "Reviews"],
  ["CHALLENGE", "Challenges"],
  ["WORKFLOW", "Workflow"],
  ["INSPIRATION", "Inspiration"],
  ["CRITIQUE", "Critique"],
  ["NEWS", "News"],
  ["EVENT", "Events"],
  ["GENERAL", "General"],
];

const SORTS: Array<[string, string]> = [
  ["newest", "Newest"],
  ["mostActive", "Most active"],
  ["oldest", "Oldest"],
];

const pillSelectSx = {
  flexShrink: 0,
  "& .MuiOutlinedInput-root": {
    height: FILTER_CONTROL_HEIGHT,
    borderRadius: FILTER_CONTROL_HEIGHT / 2,
    fontSize: "0.875rem",
  },
} as const;

/** One slim row: search on the left, topic and order as two small pills. */
const DiscussionFilters: React.FC<DiscussionFiltersProps> = ({
  filters,
  onSearchChange,
  onTypeChange,
  onSortChange,
}) => (
  <Box
    sx={{
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 1,
      mb: 1,
    }}
  >
    <InputBase
      placeholder="Search discussions"
      value={filters.search}
      onChange={(e) => onSearchChange(e.target.value)}
      inputProps={{ "aria-label": "Search discussions" }}
      startAdornment={<SearchIcon sx={{ mr: 1, color: "text.secondary" }} />}
      sx={{
        flex: "1 1 240px",
        height: FILTER_CONTROL_HEIGHT,
        px: 1.75,
        borderRadius: 999,
        bgcolor: "action.hover",
        fontSize: "0.9375rem",
      }}
    />
    <TextField
      select
      size="small"
      value={filters.type}
      onChange={(e) => onTypeChange(e.target.value)}
      slotProps={{ htmlInput: { "aria-label": "Topic" } }}
      sx={pillSelectSx}
    >
      {TYPES.map(([value, label]) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
    <TextField
      select
      size="small"
      value={filters.sortBy || "newest"}
      onChange={(e) => onSortChange(e.target.value)}
      slotProps={{ htmlInput: { "aria-label": "Sort discussions" } }}
      sx={pillSelectSx}
    >
      {SORTS.map(([value, label]) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
  </Box>
);

export default DiscussionFilters;
