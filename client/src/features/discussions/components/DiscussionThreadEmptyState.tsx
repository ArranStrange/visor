import React from "react";
import { Typography, Box } from "@mui/material";
import DiscussionComposer from "@/features/discussions/components/DiscussionComposer";
import type { UserSummary } from "@/types/graphql";

interface DiscussionThreadEmptyStateProps {
  itemType: "preset" | "filmsim";
  showPreviewOnly?: boolean;
  user: UserSummary | null;
  onCreatePost: (content: string) => void;
  isCreating?: boolean;
}

const DiscussionThreadEmptyState: React.FC<DiscussionThreadEmptyStateProps> = ({
  itemType,
  showPreviewOnly = false,
  user,
  onCreatePost,
  isCreating = false,
}) => {
  return (
    <Box component="section" sx={{ mb: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
      <>
        <Typography variant="h6" gutterBottom>
          Discussions
        </Typography>
        {!showPreviewOnly && (
          <Typography variant="body2" color="text.secondary" mb={2}>
            No discussion thread found for this {itemType}.
          </Typography>
        )}
        {user && !showPreviewOnly && (
          <DiscussionComposer
            onSubmit={onCreatePost}
            placeholder={`Start a discussion about this ${itemType}...`}
            buttonText="Start Discussion"
            isCreating={isCreating}
          />
        )}
      </>
    </Box>
  );
};

export default DiscussionThreadEmptyState;
