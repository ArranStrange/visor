import React from "react";
import { Box, Typography } from "@mui/material";
import {
  Discussion,
  DiscussionPost,
} from "@/features/discussions/types/discussions";
import Post from "@/features/discussions/components/Post";
import PostComposer from "@/features/discussions/components/PostComposer";

interface PostsSectionProps {
  discussion: Discussion;
  showComposer: boolean;
  onCreatePost: (content: string) => void;
  onEdit: (postIndex: number, content: string) => void;
  onDelete: (postIndex: number) => void;
  onReply: (postIndex: number, content: string) => void;
  onEditReply: (postIndex: number, replyIndex: number, content: string) => void;
  onDeleteReply: (postIndex: number, replyIndex: number) => void;
}

// The posts read first, like letters on a page; the reply box comes last.
const PostsSection: React.FC<PostsSectionProps> = ({
  discussion,
  showComposer,
  onCreatePost,
  onEdit,
  onDelete,
  onReply,
  onEditReply,
  onDeleteReply,
}) => {
  const posts = discussion.posts || [];

  return (
    <Box sx={{ maxWidth: 760 }}>
      {posts.length === 0 ? (
        <Typography
          color="text.secondary"
          sx={{ py: 4, borderTop: 1, borderColor: "divider" }}
        >
          No posts yet. Start the conversation below.
        </Typography>
      ) : (
        posts.map((post: DiscussionPost, index: number) => (
          <Post
            key={index}
            post={post}
            postIndex={index}
            discussionId={discussion.id}
            onEdit={onEdit}
            onDelete={onDelete}
            onReply={onReply}
            onEditReply={onEditReply}
            onDeleteReply={onDeleteReply}
          />
        ))
      )}

      {showComposer && (
        <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
          <PostComposer
            onSubmit={onCreatePost}
            placeholder="Add to the discussion..."
            buttonText="Post"
          />
        </Box>
      )}
    </Box>
  );
};

export default PostsSection;
