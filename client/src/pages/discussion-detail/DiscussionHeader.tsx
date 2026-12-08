import React from "react";
import { Avatar, Box, Link, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { formatDistanceToNow } from "date-fns";
import { Discussion } from "@/features/discussions/types/discussions";
import { discussionTitle } from "@/features/discussions/utils/discussionTitle";
import { pageTitleSx } from "@/components/ui/PageHeader";
import { pluralize } from "@/utils/pluralize";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "../../utils/cloudinary";

interface DiscussionHeaderProps {
  discussion: Discussion;
  linkedImage: string | null;
  onBackToDiscussions: (e: React.MouseEvent) => void;
  onNavigateToLinkedItem: () => void;
}

/**
 * The thread's opener: the photo it's about beside a large title, with what
 * it's linked to, who started it and how lively it is. No box around it.
 */
const DiscussionHeader: React.FC<DiscussionHeaderProps> = ({
  discussion,
  linkedImage,
  onBackToDiscussions,
  onNavigateToLinkedItem,
}) => {
  const linkedName =
    discussion.linkedTo?.preset?.title || discussion.linkedTo?.filmSim?.name;
  const linkedKind =
    discussion.linkedTo?.type === "FILMSIM" ? "film sim" : "preset";

  return (
    <Box component="header" sx={{ mb: { xs: 3, md: 5 } }}>
      <Link
        href="/discussions"
        onClick={onBackToDiscussions}
        underline="hover"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.75,
          color: "text.secondary",
          fontSize: "0.875rem",
          mb: { xs: 2, md: 3 },
        }}
      >
        <ArrowBackIcon sx={{ fontSize: 16 }} />
        Discussions
      </Link>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: linkedImage
            ? {
                xs: "minmax(0,1fr)",
                sm: "200px minmax(0,1fr)",
                md: "260px minmax(0,1fr)",
              }
            : "minmax(0,1fr)",
          gap: { xs: 2.5, sm: 4 },
          alignItems: "end",
        }}
      >
        {linkedImage && (
          <Box
            component="button"
            type="button"
            onClick={onNavigateToLinkedItem}
            aria-label={linkedName ? `Open ${linkedName}` : "Open linked item"}
            sx={{
              p: 0,
              border: 0,
              cursor: "pointer",
              borderRadius: 1,
              overflow: "hidden",
              bgcolor: "surface.raised",
              aspectRatio: { xs: "16 / 9", sm: "4 / 5" },
              "&:hover img": { transform: "scale(1.03)" },
            }}
          >
            <img
              src={optimizeImageUrl(linkedImage, 800)}
              srcSet={getResponsiveImageSrcSet(
                linkedImage,
                [400, 600, 800, 1200]
              )}
              sizes="(max-width: 600px) 100vw, 260px"
              alt=""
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
          {linkedName && (
            <Link
              component="button"
              type="button"
              onClick={onNavigateToLinkedItem}
              underline="hover"
              sx={{
                color: "text.secondary",
                fontSize: "0.875rem",
                mb: 1,
                display: "block",
                textAlign: "left",
              }}
            >
              On the {linkedKind} {linkedName}
            </Link>
          )}
          <Typography component="h1" sx={pageTitleSx}>
            {discussionTitle(discussion.title)}
          </Typography>
          <Box
            sx={{
              mt: 2,
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              columnGap: 1,
              rowGap: 0.5,
              color: "text.secondary",
              fontSize: "0.875rem",
            }}
          >
            <Avatar
              src={discussion.createdBy.avatar}
              alt=""
              sx={{ width: 24, height: 24, fontSize: 12 }}
            >
              {discussion.createdBy.username.charAt(0).toUpperCase()}
            </Avatar>
            <span>
              Started by {discussion.createdBy.username}{" "}
              {formatDate(discussion.createdAt)}
            </span>
            {/* On phones the counts take their own line, so no dot is left
                dangling at the end of the first. */}
            <Box
              component="span"
              sx={{
                whiteSpace: "nowrap",
                flexBasis: { xs: "100%", sm: "auto" },
              }}
            >
              <Box
                component="span"
                aria-hidden
                sx={{ display: { xs: "none", sm: "inline" }, mr: 1 }}
              >
                ·
              </Box>
              {pluralize(discussion.posts.length, "post")} ·{" "}
              {pluralize(discussion.followers.length, "follower")}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return "a moment ago";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "an unknown time ago";
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return "an unknown time ago";
  }
}

export default DiscussionHeader;
