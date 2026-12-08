import React from "react";
import { Avatar, Box, ButtonBase, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate } from "react-router-dom";
import { blurPlaceholderUrl, optimizeImageUrl } from "@/utils/cloudinary";
import { cardRadius } from "@/theme/cardOverlays";

/** One full-width break in the wall (see useWallBreaks). */
export type Break =
  | {
      kind: "feature";
      key: string;
      label: string;
      title: string;
      description?: string;
      photo: string;
      href: string;
      creator?: { username: string; avatar?: string | null };
    }
  | {
      kind: "list";
      key: string;
      name: string;
      description?: string | null;
      count: number;
      photos: string[];
      href: string;
      owner?: { username: string; avatar?: string | null };
    }
  | {
      kind: "creator";
      key: string;
      username: string;
      avatar?: string | null;
      count: number;
      photos: string[];
      href: string;
    };

const kicker = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase" as const,
  color: "text.secondary",
};

const headline = {
  fontWeight: 800,
  letterSpacing: "-0.03em",
  lineHeight: 1.02,
  textWrap: "balance" as const,
};

const WallBreak: React.FC<{ item: Break }> = ({ item }) => {
  if (item.kind === "feature") return <FeatureBreak item={item} />;
  return <SpreadBreak item={item} />;
};

const FeatureBreak: React.FC<{
  item: Extract<Break, { kind: "feature" }>;
}> = ({ item }) => {
  const navigate = useNavigate();
  return (
    <ButtonBase
      component="article"
      onClick={() => navigate(item.href)}
      aria-label={`${item.label}: ${item.title}`}
      sx={{
        display: "block",
        width: "100%",
        textAlign: "left",
        position: "relative",
        overflow: "hidden",
        borderRadius: cardRadius,
        height: { xs: 440, sm: 480, md: 560 },
        backgroundImage: `url("${blurPlaceholderUrl(item.photo) ?? ""}")`,
        backgroundSize: "cover",
        "& img": {
          transition: "transform 1.2s cubic-bezier(.22,1,.36,1)",
        },
        "@media (hover: hover)": {
          "&:hover img": { transform: "scale(1.03)" },
        },
      }}
    >
      <Box
        component="img"
        src={optimizeImageUrl(item.photo, 1800)}
        alt=""
        loading="lazy"
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to top, rgba(0,0,0,.82) 0%, rgba(0,0,0,.55) 28%, rgba(0,0,0,.12) 58%, rgba(0,0,0,0) 75%)",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          left: { xs: 20, md: 40 },
          right: { xs: 20, md: 40 },
          bottom: { xs: 20, md: 36 },
          color: "common.white",
          maxWidth: 820,
        }}
      >
        <Typography sx={{ ...kicker, color: "rgba(255,255,255,.75)", mb: 1.5 }}>
          {item.label}
        </Typography>
        <Typography
          component="h2"
          sx={{ ...headline, fontSize: { xs: 40, sm: 52, md: 72 }, mb: 1.5 }}
        >
          {item.title}
        </Typography>
        {item.description && (
          <Typography
            sx={{
              color: "rgba(255,255,255,.82)",
              fontSize: { xs: 14, md: 16 },
              maxWidth: 560,
              mb: 2.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.description}
          </Typography>
        )}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            component="span"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              bgcolor: "common.white",
              color: "common.black",
              fontWeight: 700,
              fontSize: 14,
              borderRadius: 99,
              px: 2,
              py: 1,
            }}
          >
            Open
            <ArrowForwardIcon sx={{ fontSize: 16 }} />
          </Box>
          {item.creator && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                fontSize: 14,
                color: "rgba(255,255,255,.85)",
              }}
            >
              <Avatar
                src={optimizeImageUrl(item.creator.avatar, 60)}
                alt=""
                sx={{ width: 24, height: 24, fontSize: 12 }}
              >
                {item.creator.username.charAt(0).toUpperCase()}
              </Avatar>
              by {item.creator.username}
            </Box>
          )}
        </Box>
      </Box>
    </ButtonBase>
  );
};

/** A list or a creator: words on the left, a run of their photos beside. */
const SpreadBreak: React.FC<{
  item: Extract<Break, { kind: "list" | "creator" }>;
}> = ({ item }) => {
  const navigate = useNavigate();
  const isList = item.kind === "list";
  const photos = item.photos.slice(0, 4);
  const person = isList ? item.owner : item;

  return (
    <ButtonBase
      component="article"
      onClick={() => navigate(item.href)}
      aria-label={isList ? `List: ${item.name}` : `Looks by ${item.username}`}
      sx={{
        display: "grid",
        width: "100%",
        textAlign: "left",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 5fr) minmax(0, 7fr)" },
        gap: { xs: 2.5, md: 5 },
        alignItems: "center",
        borderTop: 1,
        borderBottom: 1,
        borderColor: "divider",
        py: { xs: 3.5, md: 5 },
        "& .spread-photo img": {
          transition: "transform 1.2s cubic-bezier(.22,1,.36,1)",
        },
        "@media (hover: hover)": {
          "&:hover .spread-photo img": { transform: "scale(1.04)" },
          "&:hover .spread-cta": { gap: 1.25 },
        },
      }}
    >
      <Box>
        <Typography sx={{ ...kicker, mb: 1.5 }}>
          {isList
            ? `A list · ${item.count} looks`
            : `From the community · ${item.count} looks`}
        </Typography>
        <Typography
          component="h2"
          sx={{ ...headline, fontSize: { xs: 34, md: 48 }, mb: 1.5 }}
        >
          {isList ? item.name : item.username}
        </Typography>
        {isList && item.description && (
          <Typography
            color="text.secondary"
            sx={{
              mb: 2,
              maxWidth: 420,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.description}
          </Typography>
        )}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          {person && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Avatar
                src={optimizeImageUrl(person.avatar, 80)}
                alt=""
                sx={{ width: 28, height: 28, fontSize: 13 }}
              >
                {person.username.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="body2" color="text.secondary">
                {isList ? `by ${person.username}` : "Creator on Visor"}
              </Typography>
            </Box>
          )}
          <Box
            component="span"
            className="spread-cta"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              fontWeight: 600,
              fontSize: 14,
              transition: "gap .2s ease",
            }}
          >
            {isList ? "Open list" : "See profile"}
            <ArrowForwardIcon sx={{ fontSize: 16 }} />
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${photos.length}, minmax(0, 1fr))`,
          gap: { xs: 1, md: 1.5 },
        }}
      >
        {photos.map((url, i) => (
          <Box
            key={url}
            className="spread-photo"
            sx={{
              position: "relative",
              aspectRatio: "4 / 5",
              borderRadius: { xs: "10px", md: "14px" },
              overflow: "hidden",
              bgcolor: "action.hover",
              backgroundImage: `url("${blurPlaceholderUrl(url) ?? ""}")`,
              backgroundSize: "cover",
              // A gentle stagger in height so the run reads as a spread,
              // not a row of thumbnails.
              transform: { md: i % 2 ? "translateY(18px)" : "none" },
            }}
          >
            <Box
              component="img"
              src={optimizeImageUrl(url, 500)}
              alt=""
              loading="lazy"
              sx={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </Box>
        ))}
      </Box>
    </ButtonBase>
  );
};

export default WallBreak;
