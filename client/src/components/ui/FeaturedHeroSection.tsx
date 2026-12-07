import React from "react";
import { Avatar, Box, Button, Typography, useMediaQuery } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
  GET_COVER_FALLBACK,
  GET_FEATURED_ITEMS,
  type GetFeaturedItemsQueryData,
} from "../../graphql/featured";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "../../utils/cloudinary";
import AnimatedBeforeAfterSlider from "../media/AnimatedBeforeAfterSlider";
import { useMobileDetection } from "../../hooks/useMobileDetection";
import { snapSectionSx } from "./snapSection";

interface FeaturedHeroSectionProps {
  type: "preset" | "filmsim";
}

const COVER_WIDTHS = [800, 1200, 1600, 2000, 2560];
const SLIDE_INTERVAL = 5000;

// The standfirst: the description's first sentence, the way a magazine
// opens a feature with one line under the headline.
const firstSentence = (text?: string | null) =>
  text
    ?.trim()
    .match(/^.*?[.!?](\s|$)/)?.[0]
    .trim() ||
  text?.trim() ||
  "";

// Like a magazine's issue line on the cover.
const issueLabel = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
}).format(new Date());

const kickerSx = {
  fontSize: "0.6875rem",
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
} as const;

/**
 * A featured preset or film sim as a full-screen magazine cover: the photo
 * fills the screen, a thin masthead sits at the top, and the headline,
 * standfirst, byline and button sit at the bottom over a soft fade.
 *
 * Film sims mirror the layout (text on the right), so a film sim and a preset
 * featured on the same page alternate like facing pages. Presets run the
 * before/after sweep on hover; film sims crossfade through their samples.
 */
const FeaturedHeroSection: React.FC<FeaturedHeroSectionProps> = ({ type }) => {
  const navigate = useNavigate();
  const { data, loading } =
    useQuery<GetFeaturedItemsQueryData>(GET_FEATURED_ITEMS);
  const isMobile = useMobileDetection();
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );
  const [isHovered, setIsHovered] = React.useState(false);
  const [slide, setSlide] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);

  const isPreset = type === "preset";
  const featured = isPreset
    ? data?.featuredPreset?.presets?.[0]
    : data?.featuredFilmSim?.filmSims?.[0];
  // Nothing featured: fall back to the most popular, so the cover never goes
  // missing from the home page.
  const { data: fallbackData, loading: fallbackLoading } =
    useQuery<GetFeaturedItemsQueryData>(GET_COVER_FALLBACK, {
      skip: loading || !!featured,
    });
  const isFallback = !featured;
  const source = featured ? data : fallbackData;
  const preset = source?.featuredPreset?.presets?.[0];
  const filmSim = source?.featuredFilmSim?.filmSims?.[0];
  const item = isPreset ? preset : filmSim;

  const samples: string[] = React.useMemo(
    () =>
      (filmSim?.sampleImages || [])
        .map((s) => s?.url)
        .filter((url): url is string => Boolean(url)),
    [filmSim]
  );
  const slideCount = isPreset ? 0 : samples.length;

  // Film sims: a slow crossfade through the samples.
  React.useEffect(() => {
    if (slideCount < 2 || prefersReducedMotion) return;
    const timer = setInterval(
      () => setSlide((s) => (s + 1) % slideCount),
      SLIDE_INTERVAL
    );
    return () => clearInterval(timer);
  }, [slideCount, prefersReducedMotion]);

  // Nothing featured: render nothing, so the page doesn't snap to an empty
  // screen.
  if (loading || fallbackLoading || !item) return null;

  const title = preset && isPreset ? preset.title : (filmSim?.name ?? "");
  const href = isPreset ? `/preset/${item.slug}` : `/filmsim/${item.slug}`;
  const standfirst = firstSentence(item.description);
  const tags = (item.tags || [])
    .map((tag) => tag?.displayName)
    .filter(Boolean)
    .slice(0, 3);
  const mirror = !isPreset;
  const align = mirror ? "flex-end" : "flex-start";

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (slideCount < 2 || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    setSlide((s) => (s + (dx < 0 ? 1 : -1) + slideCount) % slideCount);
  };

  return (
    <Box
      component="section"
      aria-label={`${isFallback ? "Popular" : "Featured"} ${isPreset ? "preset" : "film sim"}: ${title}`}
      sx={{
        ...snapSectionSx,
        position: "relative",
        overflow: "hidden",
        cursor: "pointer",
        bgcolor: "background.default",
      }}
      onClick={() => navigate(href)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* The photo */}
      <Box sx={{ position: "absolute", inset: 0 }}>
        {preset && isPreset && preset.afterImage?.url ? (
          <AnimatedBeforeAfterSlider
            beforeImage={optimizeImageUrl(preset.beforeImage?.url, 2000)}
            afterImage={optimizeImageUrl(preset.afterImage.url, 2000)}
            beforeImageSrcSet={
              preset.beforeImage?.url
                ? getResponsiveImageSrcSet(preset.beforeImage.url, COVER_WIDTHS)
                : undefined
            }
            afterImageSrcSet={getResponsiveImageSrcSet(
              preset.afterImage.url,
              COVER_WIDTHS
            )}
            sizes="100vw"
            loading="lazy"
            label={title}
            isMobile={isMobile}
            isHovered={isHovered}
          />
        ) : (
          samples.map((url, idx) => (
            <Box
              key={url}
              component="img"
              src={optimizeImageUrl(url, 2000)}
              srcSet={getResponsiveImageSrcSet(url, COVER_WIDTHS)}
              sizes="100vw"
              loading="lazy"
              alt={`${title}, sample ${idx + 1}`}
              aria-hidden={idx !== slide}
              sx={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: idx === slide ? 1 : 0,
                transition: prefersReducedMotion ? "none" : "opacity 1.2s ease",
              }}
            />
          ))
        )}
      </Box>

      {/* Soft fades so the type reads on any photo */}
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 60%), linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0) 22%)",
        }}
      />

      {/* Masthead, clear of the site header */}
      <Box
        sx={{
          position: "absolute",
          top: { xs: 72, sm: 84 },
          left: { xs: 20, md: 40 },
          right: { xs: 20, md: 40 },
          pb: 1.5,
          display: "flex",
          flexDirection: mirror ? "row-reverse" : "row",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid rgba(255,255,255,0.18)",
          color: "common.white",
          pointerEvents: "none",
        }}
      >
        <Typography component="p" sx={kickerSx}>
          {isFallback ? "Popular" : "Featured"}{" "}
          {isPreset ? "preset" : "film sim"}
        </Typography>
        <Typography component="p" sx={{ ...kickerSx, opacity: 0.7 }}>
          {issueLabel}
        </Typography>
      </Box>

      {/* Headline block */}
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
          alignItems: align,
          textAlign: mirror ? "right" : "left",
          gap: { xs: 1.5, md: 1.75 },
          color: "common.white",
        }}
      >
        {tags.length > 0 && (
          <Typography
            component="p"
            sx={{ ...kickerSx, letterSpacing: "0.12em", opacity: 0.6 }}
          >
            {tags.join(" · ")}
          </Typography>
        )}
        <Typography
          component="h2"
          sx={{
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 0.92,
            fontSize: {
              xs: "3.25rem",
              sm: "4.5rem",
              md: "clamp(4.5rem, 8.5vw, 7.5rem)",
            },
            maxWidth: "14ch",
            overflowWrap: "break-word",
            m: 0,
          }}
        >
          {title}
        </Typography>
        {standfirst && (
          <Typography
            sx={{
              fontSize: { xs: "0.95rem", md: "1.0625rem" },
              lineHeight: 1.55,
              color: "rgba(255,255,255,0.82)",
              maxWidth: 620,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {standfirst}
          </Typography>
        )}

        <Box
          sx={{
            alignSelf: "stretch",
            mt: 0.5,
            display: "flex",
            flexDirection: mirror ? "row-reverse" : "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          {/* Byline */}
          <Box
            role="link"
            tabIndex={0}
            aria-label={`See ${item.creator.username}'s profile`}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/profile/${item.creator.id}`);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.stopPropagation();
                navigate(`/profile/${item.creator.id}`);
              }
            }}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              color: "rgba(255,255,255,0.75)",
              fontSize: "0.8125rem",
              cursor: "pointer",
              "&:hover": { color: "common.white" },
            }}
          >
            <Avatar
              src={optimizeImageUrl(item.creator.avatar, 100)}
              alt=""
              sx={{ width: 26, height: 26 }}
            >
              {item.creator.username.charAt(0).toUpperCase()}
            </Avatar>
            by {item.creator.username}
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              flexDirection: mirror ? "row" : "row-reverse",
            }}
          >
            {slideCount > 1 && (
              <Box
                sx={{ display: "flex", gap: 0.75 }}
                onClick={(e) => e.stopPropagation()}
              >
                {samples.map((url, idx) => (
                  <Box
                    key={url}
                    component="button"
                    type="button"
                    aria-label={`Show sample ${idx + 1}`}
                    aria-current={idx === slide}
                    onClick={() => setSlide(idx)}
                    sx={{
                      width: 6,
                      height: 6,
                      p: 0,
                      border: 0,
                      borderRadius: "50%",
                      bgcolor: "common.white",
                      opacity: idx === slide ? 1 : 0.35,
                      transition: "opacity .6s ease",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </Box>
            )}
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              onClick={(e) => {
                e.stopPropagation();
                navigate(href);
              }}
              sx={{
                borderRadius: 999,
                px: 2.25,
                bgcolor: "#f2f2f2",
                color: "#111",
                fontWeight: 600,
                textTransform: "none",
                whiteSpace: "nowrap",
                boxShadow: "none",
                "&:hover": { bgcolor: "common.white", boxShadow: "none" },
              }}
            >
              {isPreset ? "View preset" : "View recipe"}
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default FeaturedHeroSection;
