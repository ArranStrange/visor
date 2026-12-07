import React from "react";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "../../utils/cloudinary";
import { Box, Typography, Avatar } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import { GET_FEATURED_ITEMS } from "../../graphql/featured";
import AnimatedBeforeAfterSlider from "../media/AnimatedBeforeAfterSlider";
import { useMobileDetection } from "../../hooks/useMobileDetection";

interface FeaturedHeroSectionProps {
  type: "preset" | "filmsim";
}

const FeaturedHeroSection: React.FC<FeaturedHeroSectionProps> = ({ type }) => {
  const navigate = useNavigate();
  const { data, loading } = useQuery(GET_FEATURED_ITEMS);
  const isMobile = useMobileDetection();
  const [isHovered, setIsHovered] = React.useState(false);

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);
  const isNavigating = React.useRef(false);
  const NAVIGATION_COOLDOWN_MS = 350;

  if (loading) return null;

  const featuredItems =
    type === "preset"
      ? data?.featuredPreset?.presets
      : data?.featuredFilmSim?.filmSims;

  const item = featuredItems?.[0];
  // Nothing featured: render nothing rather than a blank block. The home
  // page shows the latest uploads instead.
  if (!item) return null;

  const images: string[] =
    type === "preset"
      ? [item.afterImage?.url].filter(Boolean)
      : (item.sampleImages || [])
          .map((s: { url?: string }) => s?.url)
          .filter(Boolean);

  const imageUrl = images[currentIndex] || "";
  const heroBeforeImageUrl = optimizeImageUrl(item.beforeImage?.url, 1600);
  const heroAfterImageUrl = optimizeImageUrl(item.afterImage?.url, 1600);
  const heroImageUrl = optimizeImageUrl(imageUrl, 1600);

  const goNext = () => {
    if (images.length < 2) return;
    setCurrentIndex((p) => (p + 1) % images.length);
  };

  const goPrev = () => {
    if (images.length < 2) return;
    setCurrentIndex((p) => (p - 1 + images.length) % images.length);
  };
  const onWheel = (e: React.WheelEvent) => {
    if (images.length < 2 || isNavigating.current) return;
    const deltaX = e.deltaX;
    if (Math.abs(deltaX) < 10) return;
    isNavigating.current = true;
    if (deltaX > 0) goNext();
    else goPrev();
    setTimeout(() => {
      isNavigating.current = false;
    }, NAVIGATION_COOLDOWN_MS);
  };
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (
      images.length < 2 ||
      touchStartX.current === null ||
      isNavigating.current
    )
      return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 30) {
      isNavigating.current = true;
      if (dx < 0) goNext();
      else goPrev();
      setTimeout(() => {
        isNavigating.current = false;
      }, NAVIGATION_COOLDOWN_MS);
    }
    touchStartX.current = null;
  };

  const title = type === "preset" ? item.title : item.name;

  return (
    <Box
      sx={{
        width: { xs: "100%", md: "70%" },
        mx: "auto",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: { xs: 2, md: 3 },
        py: { xs: 2, md: 4 },
      }}
    >
      {/* Header Row: Title, Description, Avatar */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr auto", md: "1fr 1fr auto" },
          columnGap: { xs: 1, md: 2 },
          rowGap: { xs: 1, md: 1.5 },
          alignItems: "center",
          px: { xs: 1.5, sm: 2, md: 0 },
        }}
      >
        <Typography
          variant="h1"
          sx={{
            fontWeight: 900,
            letterSpacing: { xs: -0.5, md: -1 },
            fontSize: { xs: "2rem", sm: "2.6rem", md: "4rem" },
            lineHeight: 1.03,
            whiteSpace: "pre-wrap",
            color: "text.primary",
            textTransform: "uppercase",
          }}
        >
          {title}
        </Typography>

        <Box sx={{ display: { xs: "none", md: "block" } }}>
          {item.description && (
            <Typography
              variant="body1"
              sx={{
                color: (theme) => theme.palette.text.secondary,
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                fontSize: { md: "0.88rem", lg: "0.96rem" },
                lineHeight: 1.55,
              }}
            >
              {item.description}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 1,
          }}
        >
          <Avatar
            src={optimizeImageUrl(item.creator.avatar, 100)}
            alt={item.creator.username}
            sx={{
              width: { xs: 40, sm: 46 },
              height: { xs: 40, sm: 46 },
              cursor: "pointer",
              boxShadow: 3,
            }}
            onClick={() => navigate(`/profile/${item.creator.id}`)}
          >
            {item.creator.username.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="caption" color="text.secondary">
            {type === "preset" ? "Featured Preset" : "Featured Film Sim"}
          </Typography>
        </Box>
      </Box>

      {/* Image Area (uninterrupted) */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          flex: 1,
          minHeight: { xs: 300, md: 420 },
          overflow: "hidden",
          borderRadius: { xs: 2, md: 3 },
          cursor: "pointer",
          boxShadow: (theme) =>
            `0 8px 30px ${theme.palette.overlay.scrimSubtle}`,
          transition: "transform .25s ease, box-shadow .25s ease",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: (theme) =>
              `0 12px 36px ${theme.palette.overlay.scrimSubtle}`,
          },
        }}
        onClick={() => navigate(`/${type}/${item.slug}`)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Type badge */}
        <Typography
          variant="caption"
          sx={{
            position: "absolute",
            top: 15,
            left: 15,
            zIndex: 2,
            backgroundColor: "overlay.scrimHeavy",
            color: "overlay.white",
            px: 1,
            py: 0.25,
            borderRadius: 1,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          {type === "preset" ? "Preset" : "Film Sim"}
        </Typography>
        {type === "preset" && item.afterImage?.url && item.beforeImage?.url ? (
          <AnimatedBeforeAfterSlider
            beforeImage={heroBeforeImageUrl}
            afterImage={heroAfterImageUrl}
            beforeImageSrcSet={getResponsiveImageSrcSet(
              item.beforeImage.url,
              [640, 1024, 1600]
            )}
            afterImageSrcSet={getResponsiveImageSrcSet(
              item.afterImage.url,
              [640, 1024, 1600]
            )}
            sizes="(max-width: 900px) 100vw, 70vw"
            loading="eager"
            label={item.title}
            isMobile={isMobile}
            isHovered={isHovered}
          />
        ) : (
          imageUrl && (
            <img
              src={heroImageUrl}
              srcSet={getResponsiveImageSrcSet(imageUrl, [640, 1024, 1600])}
              sizes="(max-width: 900px) 100vw, 70vw"
              loading="eager"
              alt={title}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )
        )}

        {/* Pagination dots overlay on image */}
        {images.length > 1 && (
          <Box
            sx={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 8,
              display: "flex",
              justifyContent: "center",
              gap: 1.25,
              pointerEvents: "auto",
              backgroundColor: "overlay.scrimHeavy",
              py: 0.5,
              px: 1,
              borderRadius: 999,
              width: "fit-content",
              mx: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((_, idx) => (
              <Box
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                sx={{
                  width: idx === currentIndex ? 12 : 10,
                  height: idx === currentIndex ? 12 : 10,
                  borderRadius: "50%",
                  backgroundColor:
                    idx === currentIndex ? "overlay.white" : "transparent",
                  border: "2px solid",
                  borderColor: "overlay.white",
                  cursor: "pointer",
                  transition: "all .2s ease",
                }}
              />
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default FeaturedHeroSection;
