import React from "react";
import { Avatar, Box, IconButton, Typography } from "@mui/material";
import InstagramIcon from "@mui/icons-material/Instagram";
import { useNavigate } from "react-router-dom";
import { optimizeImageUrl } from "@/utils/cloudinary";
import DetailBackButton from "./DetailBackButton";

interface Creator {
  id: string;
  username: string;
  avatar?: string;
  instagram?: string;
}

interface DetailOpenerProps {
  /** The photo, slider or gallery that fills the opener. */
  media: React.ReactNode;
  kicker: string;
  title: string;
  creator?: Creator;
  /** Text on the right, matching the film sim cover on the home page. */
  mirror?: boolean;
  /** Controls set above the kicker, such as a list's photo strip. */
  above?: React.ReactNode;
}

/**
 * The top of a preset or film sim page, set like the home cover: the photo
 * runs edge to edge and most of a screen tall, and the title and byline sit
 * over a soft fade at the bottom. The text ignores the pointer (apart from
 * the byline), so a before/after slider underneath still drags anywhere.
 */
const DetailOpener: React.FC<DetailOpenerProps> = ({
  media,
  kicker,
  title,
  creator,
  mirror = false,
  above,
}) => {
  const navigate = useNavigate();
  const goToProfile = () => creator && navigate(`/profile/${creator.id}`);

  return (
    <Box
      component="section"
      aria-label={title}
      sx={{
        position: "relative",
        height: { xs: "min(72svh, 620px)", md: "min(82svh, 860px)" },
        minHeight: 360,
        bgcolor: "surface.sunken",
        overflow: "hidden",
      }}
    >
      <Box sx={{ position: "absolute", inset: 0 }}>{media}</Box>

      <DetailBackButton />

      <Box
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.35) 30%, rgba(0,0,0,0) 55%)",
        }}
      />

      <Box
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          px: { xs: 2.5, md: 5 },
          pb: { xs: 3, md: 5 },
          display: "flex",
          flexDirection: "column",
          alignItems: mirror ? "flex-end" : "flex-start",
          textAlign: mirror ? "right" : "left",
          gap: { xs: 1.25, md: 1.5 },
          color: "common.white",
          pointerEvents: "none",
        }}
      >
        {above && (
          <Box sx={{ pointerEvents: "auto", maxWidth: "100%", mb: { xs: 0.5, md: 1 } }}>
            {above}
          </Box>
        )}
        <Typography
          component="p"
          sx={{
            fontSize: "0.6875rem",
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            opacity: 0.75,
          }}
        >
          {kicker}
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 0.95,
            fontSize: {
              xs: "2.75rem",
              sm: "3.75rem",
              md: "clamp(4rem, 7vw, 6.5rem)",
            },
            maxWidth: "14ch",
            overflowWrap: "break-word",
            m: 0,
          }}
        >
          {title}
        </Typography>
        {creator && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexDirection: mirror ? "row-reverse" : "row",
              pointerEvents: "auto",
            }}
          >
            <Box
              component="button"
              type="button"
              onClick={goToProfile}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                flexDirection: mirror ? "row-reverse" : "row",
                p: 0,
                border: 0,
                bgcolor: "transparent",
                color: "rgba(255,255,255,0.8)",
                font: "inherit",
                fontSize: "0.875rem",
                cursor: "pointer",
                "&:hover": { color: "common.white" },
              }}
            >
              <Avatar
                src={optimizeImageUrl(creator.avatar, 100)}
                alt=""
                sx={{ width: 28, height: 28 }}
              >
                {creator.username.charAt(0).toUpperCase()}
              </Avatar>
              by {creator.username}
            </Box>
            {creator.instagram && (
              <IconButton
                href={`https://instagram.com/${creator.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${creator.username} on Instagram`}
                size="small"
                sx={{ color: "rgba(255,255,255,0.8)" }}
              >
                <InstagramIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default DetailOpener;
