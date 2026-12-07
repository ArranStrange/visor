import React from "react";
import { pluralize } from "@/utils/pluralize";
import {
  Box,
  Typography,
  Avatar,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@apollo/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Discussion as DiscussionType } from "@/features/discussions/types/discussions";
import { User } from "@/features/discussions/types/discussions";
import {
  getDiscussionTypeIcon,
  getDiscussionTypeLabel,
} from "@/features/discussions/utils/discussionIcons";
import { formatDate } from "@/utils/dateUtils";
import { isUserFollowing } from "@/features/discussions/utils/discussionUtils";
import {
  ADMIN_DELETE_DISCUSSION,
  GET_DISCUSSIONS,
} from "@/features/discussions/graphql/discussions";
import { getResponsiveImageSrcSet, optimizeImageUrl } from "@/utils/cloudinary";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import { discussionTitle } from "@/features/discussions/utils/discussionTitle";

interface DiscussionCardProps {
  discussion: DiscussionType;
  user: User | null;
  searchTerm: string;
  onFollow: (discussionId: string, isFollowed: boolean) => void;
  onDelete?: (discussionId: string) => void;
  onEdit?: (discussionId: string) => void;
}

const DiscussionCard: React.FC<DiscussionCardProps> = ({
  discussion,
  user,
  onFollow,
  onDelete,
  onEdit,
}) => {
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [adminDeleteDiscussion] = useMutation(ADMIN_DELETE_DISCUSSION, {
    refetchQueries: [GET_DISCUSSIONS],
  });

  const handleChipClick = () => {
    if (discussion.linkedTo.refId) {
      const path =
        discussion.linkedTo.type === "PRESET" &&
        discussion.linkedTo.preset?.slug
          ? `/preset/${discussion.linkedTo.preset.slug}`
          : discussion.linkedTo.type === "FILMSIM" &&
              discussion.linkedTo.filmSim?.slug
            ? `/filmsim/${discussion.linkedTo.filmSim.slug}`
            : null;
      if (path) {
        navigate(path);
      }
    }
  };

  const handleFollow = () => {
    onFollow(discussion.id, isUserFollowing(discussion, user));
  };

  const handleViewDiscussion = () => {
    navigate(`/discussions/${discussion.id}`);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleAdminDelete = async () => {
    try {
      await adminDeleteDiscussion({
        variables: { id: discussion.id },
      });
      if (onDelete) {
        onDelete(discussion.id);
      }
      handleMenuClose();
    } catch (error) {
      console.error("Error deleting discussion:", error);
    }
  };

  const handleAdminEdit = () => {
    if (onEdit) {
      onEdit(discussion.id);
    }
    handleMenuClose();
  };

  // Get image URL from linked preset or filmSim
  const getLinkedImage = () => {
    const presetCover =
      discussion.linkedTo.type === "PRESET" && discussion.linkedTo.preset
        ? getPresetCoverUrl(discussion.linkedTo.preset)
        : undefined;
    if (presetCover) {
      return presetCover;
    }
    if (
      discussion.linkedTo.type === "FILMSIM" &&
      discussion.linkedTo.filmSim?.sampleImages?.[0]?.url
    ) {
      return discussion.linkedTo.filmSim.sampleImages[0].url;
    }
    return null;
  };

  const linkedImage = getLinkedImage();
  const following = isUserFollowing(discussion, user);
  const latestPost = [...(discussion.posts || [])]
    .filter((post) => post?.content?.trim())
    .sort(
      (x, y) =>
        new Date(y.timestamp).getTime() - new Date(x.timestamp).getTime()
    )[0];
  const linkedName =
    discussion.linkedTo?.preset?.title || discussion.linkedTo?.filmSim?.name;

  // Clicks on the controls inside the row must not open the thread.
  const stop =
    (fn: (e: React.MouseEvent<HTMLElement>) => void) =>
    (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      fn(e);
    };

  return (
    <Box
      component="article"
      role="link"
      tabIndex={0}
      aria-label={discussionTitle(discussion.title)}
      onClick={handleViewDiscussion}
      onKeyDown={(e) => {
        if (e.key === "Enter") handleViewDiscussion();
      }}
      sx={{
        display: "grid",
        gridTemplateColumns: linkedImage
          ? { xs: "72px minmax(0,1fr) auto", sm: "112px minmax(0,1fr) auto" }
          : "minmax(0,1fr) auto",
        columnGap: { xs: 1.75, sm: 2.5 },
        alignItems: "start",
        py: { xs: 2.25, sm: 3 },
        borderTop: 1,
        borderColor: "divider",
        cursor: "pointer",
        outline: "none",
        "&:hover .discussion-title": { textDecoration: "underline" },
        "&:hover img": { transform: "scale(1.04)" },
        "&:focus-visible": {
          outline: "2px solid",
          outlineColor: "text.primary",
          outlineOffset: 2,
        },
      }}
    >
      {linkedImage && (
        <Box
          sx={{
            aspectRatio: "4 / 5",
            borderRadius: 1,
            overflow: "hidden",
            bgcolor: "surface.raised",
          }}
        >
          <img
            src={optimizeImageUrl(linkedImage, 320)}
            srcSet={getResponsiveImageSrcSet(linkedImage, [160, 240, 320])}
            sizes="(max-width: 600px) 72px, 112px"
            loading="lazy"
            alt={linkedName || ""}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              transition: "transform .5s ease",
            }}
          />
        </Box>
      )}

      <Box sx={{ minWidth: 0 }}>
        {discussion.linkedTo?.refId && (
          <Box
            component="button"
            type="button"
            onClick={stop(handleChipClick)}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              p: 0,
              mb: 0.5,
              border: 0,
              bgcolor: "transparent",
              color: "text.secondary",
              font: "inherit",
              fontSize: "0.8125rem",
              cursor: "pointer",
              "& svg": { fontSize: 15 },
              "&:hover": { color: "text.primary" },
            }}
          >
            {getDiscussionTypeIcon(discussion.linkedTo.type)}
            {getDiscussionTypeLabel(discussion.linkedTo.type)}
          </Box>
        )}
        <Typography
          component="h3"
          className="discussion-title"
          sx={{
            fontWeight: 700,
            letterSpacing: "-0.015em",
            lineHeight: 1.2,
            fontSize: { xs: "1.0625rem", sm: "1.3125rem" },
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {discussionTitle(discussion.title)}
        </Typography>

        {latestPost && (
          <Typography
            sx={{
              mt: 0.75,
              color: "text.secondary",
              fontSize: { xs: "0.875rem", sm: "0.9375rem" },
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            <Box
              component="span"
              sx={{ color: "text.primary", fontWeight: 600 }}
            >
              {latestPost.username}:
            </Box>{" "}
            {latestPost.content}
          </Typography>
        )}

        <Box
          sx={{
            mt: 1,
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            columnGap: 1,
            color: "text.secondary",
            fontSize: "0.8125rem",
          }}
        >
          <Avatar
            src={discussion.createdBy.avatar}
            alt=""
            sx={{ width: 18, height: 18, fontSize: 10 }}
          >
            {discussion.createdBy.username.charAt(0).toUpperCase()}
          </Avatar>
          <span>{discussion.createdBy.username}</span>
          <span aria-hidden>·</span>
          <span>{pluralize(discussion.posts.length, "post")}</span>
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            · active {formatDate(discussion.updatedAt)}
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", mt: -0.5 }}>
        <Tooltip title={following ? "Unfollow" : "Follow"}>
          <IconButton
            size="small"
            onClick={stop(handleFollow)}
            aria-label={following ? "Unfollow discussion" : "Follow discussion"}
            aria-pressed={following}
            color={following ? "primary" : "default"}
          >
            {following ? (
              <BookmarkIcon fontSize="small" />
            ) : (
              <BookmarkBorderIcon fontSize="small" />
            )}
          </IconButton>
        </Tooltip>
        {isAdmin && (
          <Tooltip title="Admin options">
            <IconButton
              size="small"
              onClick={stop(handleMenuOpen)}
              aria-label="Admin options"
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Admin Menu */}
      <Menu
        onClick={(e) => e.stopPropagation()}
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem onClick={handleAdminEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit Discussion</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleAdminDelete} sx={{ color: "error.main" }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete Discussion</ListItemText>
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default DiscussionCard;
