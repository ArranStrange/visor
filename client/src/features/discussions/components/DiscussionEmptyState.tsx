import React from "react";
import { Box, Typography, Button } from "@mui/material";
import { DiscussionFilters as DiscussionFiltersType } from "@/features/discussions/types/discussionFilters";

interface DiscussionEmptyStateProps {
  filters: DiscussionFiltersType;
  onClearSearch: () => void;
}

const DiscussionEmptyState: React.FC<DiscussionEmptyStateProps> = ({
  filters,
  onClearSearch,
}) => {
  const hasActiveFilters = filters.search || filters.type !== "all";

  return (
    // The same dashed empty state as profiles and lists.
    <Box
      sx={{
        py: 6,
        px: 3,
        border: 1,
        borderStyle: "dashed",
        borderColor: "divider",
        borderRadius: 1,
        textAlign: "center",
        color: "text.secondary",
      }}
    >
      <Typography sx={{ color: "text.primary", fontWeight: 600, mb: 0.5 }}>
        No discussions found
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {hasActiveFilters
          ? "Try adjusting your search or filters to find more discussions."
          : "Be the first to start a discussion!"}
      </Typography>
      {hasActiveFilters && (
        <Button variant="outlined" onClick={onClearSearch} sx={{ mt: 2.5 }}>
          Clear filters
        </Button>
      )}
    </Box>
  );
};

export default DiscussionEmptyState;
