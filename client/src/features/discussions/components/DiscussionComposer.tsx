import React from "react";
import { Box } from "@mui/material";
import PostComposer from "@/features/discussions/components/PostComposer";

interface DiscussionComposerProps {
  onSubmit: (content: string) => void;
  placeholder?: string;
  buttonText?: string;
  isCreating?: boolean;
  showPreviewOnly?: boolean;
}

const DiscussionComposer: React.FC<DiscussionComposerProps> = ({
  onSubmit,
  placeholder = "Add to the discussion...",
  buttonText = "Post",
  isCreating = false,
  showPreviewOnly = false,
}) => {
  if (showPreviewOnly) {
    return null;
  }

  return (
    <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <PostComposer
        onSubmit={onSubmit}
        placeholder={placeholder}
        buttonText={isCreating ? "Posting..." : buttonText}
      />
    </Box>
  );
};

export default DiscussionComposer;
