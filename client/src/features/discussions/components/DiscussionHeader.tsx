import React from "react";
import { pluralize } from "@/utils/pluralize";
import {
  Box,
  Typography,
  Button,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
} from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import CameraIcon from "@mui/icons-material/CameraAlt";
import PresetIcon from "@mui/icons-material/Palette";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Discussion as DiscussionType } from "@/features/discussions/types/discussions";
import { discussionTitle } from "@/features/discussions/utils/discussionTitle";

interface DiscussionHeaderProps {
  discussion: DiscussionType;
  isUserFollowing: boolean;
  onFollow: () => void;
  isEmbedded?: boolean;
  minimalHeader?: boolean;
}

const DiscussionHeader: React.FC<DiscussionHeaderProps> = ({
  discussion,
  isUserFollowing,
  onFollow,
  isEmbedded = true,
  minimalHeader = false,
}) => {
  const navigate = useNavigate();

  const formatDate = (dateString: string | undefined | null): string => {
    if (!dateString) return "a moment ago";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "an unknown time ago";
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (e) {
      return "an unknown time ago";
    }
  };

  if (minimalHeader) {
    return (
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography
          component="h2"
          sx={{ fontWeight: 800, letterSpacing: "-0.02em", fontSize: "1.5rem" }}
        >
          Discussion
        </Typography>
        <Box display="flex" alignItems="center" gap={1}>
          <Tooltip title={isUserFollowing ? "Unfollow" : "Follow"}>
            <IconButton
              size="small"
              onClick={onFollow}
              aria-label={
                isUserFollowing ? "Unfollow discussion" : "Follow discussion"
              }
              aria-pressed={isUserFollowing}
              color={isUserFollowing ? "primary" : "default"}
            >
              {isUserFollowing ? <BookmarkIcon /> : <BookmarkBorderIcon />}
            </IconButton>
          </Tooltip>

          {isEmbedded && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => navigate(`/discussions/${discussion.id}`)}
              sx={{ borderRadius: 999 }}
            >
              Open thread
            </Button>
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Box display="flex" alignItems="flex-start" gap={2}>
      <Avatar
        src={discussion.createdBy.avatar}
        sx={{ width: 50, height: 50, mt: 0.5 }}
      >
        {discussion.createdBy.username.charAt(0).toUpperCase()}
      </Avatar>
      <Box flex={1}>
        <Box display="flex" alignItems="center" gap={1} mb={1}>
          <Typography variant="h4" component="h1" sx={{ flex: 1 }}>
            {discussionTitle(discussion.title)}
          </Typography>

          <Tooltip title={isUserFollowing ? "Unfollow" : "Follow"}>
            <IconButton
              size="small"
              onClick={onFollow}
              aria-label={
                isUserFollowing ? "Unfollow discussion" : "Follow discussion"
              }
              aria-pressed={isUserFollowing}
              color={isUserFollowing ? "primary" : "default"}
            >
              {isUserFollowing ? <BookmarkIcon /> : <BookmarkBorderIcon />}
            </IconButton>
          </Tooltip>

          {isEmbedded && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => navigate(`/discussions/${discussion.id}`)}
              sx={{ borderRadius: 999 }}
            >
              Open thread
            </Button>
          )}
        </Box>

        {discussion.linkedTo && (
          <Box display="flex" gap={1} mb={2}>
            <Chip
              icon={
                discussion.linkedTo.type === "PRESET" ? (
                  <PresetIcon />
                ) : (
                  <CameraIcon />
                )
              }
              label={
                discussion.linkedTo.preset?.title ||
                discussion.linkedTo.filmSim?.name
              }
              size="small"
              variant="outlined"
              onClick={() => {
                const path =
                  discussion.linkedTo.type === "PRESET"
                    ? `/preset/${discussion.linkedTo.preset?.slug}`
                    : `/filmsim/${discussion.linkedTo.filmSim?.slug}`;
                navigate(path);
              }}
              sx={{ cursor: "pointer" }}
            />
          </Box>
        )}

        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">
            by {discussion.createdBy.username}
            {" • "}
            {formatDate(discussion.createdAt)}
          </Typography>
          <Box display="flex" gap={1}>
            <Typography variant="caption" color="text.secondary">
              {pluralize(discussion.posts.length, "post")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {pluralize(discussion.followers.length, "follower")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Last activity {formatDate(discussion.updatedAt)}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default DiscussionHeader;
