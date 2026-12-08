import React from "react";
import { Avatar, Box, Button, Container, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import { GET_DISCUSSIONS } from "@/features/discussions/graphql/discussions";
import { optimizeImageUrl } from "../../utils/cloudinary";
import { homeKickerSx, snapSectionSx } from "./snapSection";

interface QuotePost {
  id: string;
  username: string;
  avatar?: string | null;
  content: string;
  timestamp?: string | null;
}

interface QuoteDiscussion {
  id: string;
  title: string;
  linkedTo?: {
    type?: string | null;
    preset?: { title: string } | null;
    filmSim?: { name: string } | null;
  } | null;
  posts?: QuotePost[] | null;
}

interface DiscussionsData {
  getDiscussions?: { discussions: QuoteDiscussion[] } | null;
}

const MIN_LENGTH = 40;
const MAX_LENGTH = 220;

/** A post that answers someone ("@name, though…") doesn't stand alone. */
const isReply = (content: string) => /^\s*@/.test(content);

/**
 * A line from a recent discussion set as a pull-quote between the home
 * covers, so the page shows people talking about the work, not only the
 * work. Picks the newest post of a readable length that isn't a reply to
 * someone; renders nothing if there isn't one.
 */
const HomeDiscussionQuote: React.FC = () => {
  const navigate = useNavigate();
  const { data } = useQuery<DiscussionsData>(GET_DISCUSSIONS, {
    variables: { page: 1, limit: 10, hideEmpty: true },
  });

  const pick = React.useMemo(() => {
    const candidates = (data?.getDiscussions?.discussions ?? []).flatMap(
      (discussion) =>
        (discussion.posts ?? [])
          .map((post) => ({ discussion, post, text: post.content.trim() }))
          .filter(
            ({ text }) =>
              !isReply(text) &&
              text.length >= MIN_LENGTH &&
              text.length <= MAX_LENGTH
          )
    );
    const time = (p: QuotePost) =>
      p.timestamp ? new Date(p.timestamp).getTime() || 0 : 0;
    return candidates.sort((a, b) => time(b.post) - time(a.post))[0];
  }, [data]);

  if (!pick) return null;

  const { discussion, post, text } = pick;
  const subject =
    discussion.linkedTo?.preset?.title ?? discussion.linkedTo?.filmSim?.name;
  const kind = discussion.linkedTo?.preset
    ? "preset"
    : discussion.linkedTo?.filmSim
      ? "film sim"
      : null;
  const href = `/discussions/${discussion.id}`;
  const quote = text;

  return (
    <Box
      component="section"
      aria-label="From the discussions"
      sx={{
        ...snapSectionSx,
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      <Container maxWidth="md" sx={{ pt: { xs: 7, md: 8 } }}>
        <Box
          sx={{
            pb: 1.5,
            mb: { xs: 3, md: 5 },
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Typography component="p" sx={homeKickerSx}>
            From the discussions
          </Typography>
        </Box>

        <Box
          component="blockquote"
          sx={{ m: 0, position: "relative" }}
          cite={href}
        >
          <Typography
            component="p"
            sx={{
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
              fontSize: {
                xs: "2rem",
                sm: "2.75rem",
                md: "clamp(2.75rem, 5vw, 3.75rem)",
              },
              textIndent: "-0.45em",
              "&::before": { content: '"“"' },
              "&::after": { content: '"”"' },
            }}
          >
            {quote}
          </Typography>
        </Box>

        <Box
          sx={{
            mt: { xs: 3, md: 5 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              color: "text.secondary",
              fontSize: "0.875rem",
              minWidth: 0,
            }}
          >
            <Avatar
              src={optimizeImageUrl(post.avatar ?? undefined, 100)}
              alt=""
              sx={{ width: 32, height: 32 }}
            >
              {post.username?.charAt(0)?.toUpperCase()}
            </Avatar>
            <span>
              {post.username}
              {subject && kind ? `, on the ${kind} ${subject}` : ""}
            </span>
          </Box>
          <Button
            variant="outlined"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            onClick={() => navigate(href)}
          >
            Join the discussion
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default HomeDiscussionQuote;
