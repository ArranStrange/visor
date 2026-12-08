import React from "react";
import { Box, Container, InputBase, Stack, type Theme } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
  SEARCH_TAGS,
  SEARCH_TAGS_OPTIONS,
  type SearchTagsQueryData,
} from "../../graphql/tags";
import {
  GET_FEATURED_PHOTO,
  type GetFeaturedPhotoQueryData,
} from "../../graphql/featured";
import type { TagSummary } from "../../types/graphql";

/** A tag shortcut: plain text that is still a real, focusable button. */
const tagSx = (onPhoto: boolean) => ({
  appearance: "none",
  border: 0,
  background: "none",
  font: "inherit",
  fontSize: "1rem",
  cursor: "pointer",
  px: 0.75,
  py: 0.5,
  borderRadius: 1,
  whiteSpace: "nowrap",
  flexShrink: 0,
  textTransform: "lowercase" as const,
  color: onPhoto ? "overlay.white" : "text.primary",
  opacity: 0.8,
  transition: "opacity 0.2s",
  textShadow: (theme: Theme) =>
    onPhoto ? `0 1px 3px ${theme.palette.overlay.scrimStrong}` : "none",
  "&:hover": {
    opacity: 1,
    textDecoration: "underline",
    textUnderlineOffset: "4px",
  },
  "&:focus-visible": {
    opacity: 1,
    outline: "2px solid currentColor",
    outlineOffset: "-2px",
  },
});

const SearchHero: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = React.useState("");
  const logoUrl = new URL("../../assets/VISOR.png", import.meta.url).href;

  const { data: tagData } = useQuery<SearchTagsQueryData>(
    SEARCH_TAGS,
    SEARCH_TAGS_OPTIONS
  );
  const allTags =
    tagData?.searchTags?.filter((tag): tag is TagSummary =>
      Boolean(tag?.displayName)
    ) || [];

  const { data: featuredPhotoData } =
    useQuery<GetFeaturedPhotoQueryData>(GET_FEATURED_PHOTO);
  const featuredPhoto = featuredPhotoData?.getFeaturedPhoto;

  // Which ends of the tag row have tags scrolled out of view.
  const rowRef = React.useRef<HTMLDivElement>(null);
  const [fades, setFades] = React.useState({ start: false, end: false });
  const updateFades = React.useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const start = row.scrollLeft > 1;
    const end = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setFades((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end }
    );
  }, []);
  React.useEffect(() => {
    updateFades();
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateFades);
    observer.observe(row);
    return () => observer.disconnect();
  }, [updateFades, allTags.length]);
  const rowMask = `linear-gradient(to right, ${
    fades.start ? "transparent, #000 40px" : "#000"
  }, ${fades.end ? "#000 calc(100% - 40px), transparent" : "#000"})`;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <Container maxWidth="lg" sx={{ position: "relative", zIndex: 2 }}>
      <Stack alignItems="center" spacing={4}>
        <Box
          component="img"
          src={logoUrl}
          alt="VISOR logo"
          sx={{
            height: { xs: 33, md: 44 },
            filter: (theme) =>
              featuredPhoto
                ? `drop-shadow(0 2px 8px ${theme.palette.overlay.scrimStrong})`
                : "none",
          }}
        />
        <Box
          component="form"
          onSubmit={handleSearch}
          sx={{ width: "100%", display: "flex", justifyContent: "center" }}
        >
          <InputBase
            placeholder="Search VISOR..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            fullWidth={false}
            sx={{
              px: 2.5,
              py: 2,
              borderRadius: 6,
              backgroundColor: featuredPhoto
                ? "overlay.scrimStrong"
                : "action.hover",
              backdropFilter: featuredPhoto ? "blur(10px)" : "none",
              color: featuredPhoto ? "overlay.white" : "inherit",
              fontSize: { xs: "1rem", md: "1.05rem" },
              width: { xs: "100%", sm: "80%", md: 600 },
              height: { xs: 44, md: 50 },
              "& ::placeholder": {
                color: featuredPhoto ? "overlay.whiteSoft" : "inherit",
                opacity: 1,
              },
            }}
          />
        </Box>

        {/* Tag shortcuts */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            width: { xs: "100%", sm: "80%", md: 600 },
            mx: "auto",
          }}
        >
          <Box
            component="button"
            type="button"
            onClick={() => navigate("/search")}
            sx={{ ...tagSx(Boolean(featuredPhoto)), flexShrink: 0 }}
          >
            all
          </Box>

          <Box
            ref={rowRef}
            onScroll={updateFades}
            sx={{
              display: "flex",
              gap: 1,
              overflowX: "auto",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
              flex: 1,
              scrollSnapType: "x proximity",
              "& > *": { scrollSnapAlign: "start" },
              // Fade whichever edge has more tags past it, so the row reads
              // as scrollable rather than cut off.
              maskImage: rowMask,
              WebkitMaskImage: rowMask,
            }}
          >
            {allTags.map((tag) => (
              <Box
                component="button"
                type="button"
                key={tag.id}
                onClick={() =>
                  navigate(`/search?tag=${encodeURIComponent(tag.displayName)}`)
                }
                sx={tagSx(Boolean(featuredPhoto))}
              >
                {tag.displayName.toLowerCase()}
              </Box>
            ))}
          </Box>
        </Box>
      </Stack>
    </Container>
  );
};

export default SearchHero;
