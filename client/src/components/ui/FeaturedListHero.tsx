import React from "react";
import { Avatar, Box, Button, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
  GET_FEATURED_ITEMS,
  type FeaturedUserList,
  type GetFeaturedItemsQueryData,
} from "../../graphql/featured";
import { BROWSE_USER_LISTS } from "@/features/lists/graphql/lists";
import {
  ListCrossfade,
  ListPhotoStrip,
} from "@/features/lists/components/ListFilmstrip";
import {
  STRIP_MAX,
  listPhotos,
  useListSlide,
} from "@/features/lists/hooks/useListFilmstrip";
import { optimizeImageUrl } from "../../utils/cloudinary";
import { pluralize } from "@/utils/pluralize";
import { homeKickerSx, snapSectionSx } from "./snapSection";

const issueLabel = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
}).format(new Date());

/** "home" fills the screen between the home covers (under the clear
 * header); "page" opens the lists page, most of a screen tall. */
type CoverVariant = "home" | "page";

interface CoverProps {
  list: FeaturedUserList;
  featured: boolean;
  photos: string[];
  onOpen: () => void;
  variant?: CoverVariant;
}

const Masthead: React.FC<{
  featured: boolean;
  photoCount: number;
  variant: CoverVariant;
}> = ({ featured, photoCount, variant }) => (
  <Box
    sx={{
      position: "absolute",
      top: variant === "home" ? { xs: 72, sm: 84 } : { xs: 20, md: 28 },
      left: { xs: 20, md: 40 },
      right: { xs: 20, md: 40 },
      pb: 1.5,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottom: "1px solid rgba(255,255,255,0.18)",
      color: "common.white",
      pointerEvents: "none",
      zIndex: 2,
    }}
  >
    <Typography component="p" sx={homeKickerSx}>
      {featured ? "Featured list" : "From the lists"}
    </Typography>
    <Typography component="p" sx={{ ...homeKickerSx, opacity: 0.7 }}>
      {pluralize(photoCount, "photo")}
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
        {" "}
        · {issueLabel}
      </Box>
    </Typography>
  </Box>
);

const Headline: React.FC<CoverProps & { children?: React.ReactNode }> = ({
  list,
  onOpen,
  children,
}) => {
  const total = (list.presets?.length || 0) + (list.filmSims?.length || 0);
  return (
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
        gap: { xs: 1.5, md: 1.75 },
        color: "common.white",
        zIndex: 2,
      }}
    >
      {children}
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
        {list.name}
      </Typography>
      {list.description && (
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
          {list.description}
        </Typography>
      )}
      <Box
        sx={{
          mt: 0.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: "rgba(255,255,255,0.75)",
            fontSize: "0.8125rem",
          }}
        >
          <Avatar
            src={optimizeImageUrl(list.owner?.avatar, 100)}
            alt=""
            sx={{ width: 26, height: 26 }}
          >
            {list.owner?.username?.charAt(0)?.toUpperCase()}
          </Avatar>
          by {list.owner?.username} · {pluralize(total, "item")}
        </Box>
        <Button
          variant="contained"
          endIcon={<ArrowForwardIcon fontSize="small" />}
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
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
          Open the list
        </Button>
      </Box>
    </Box>
  );
};

const scrim = (
  <Box
    aria-hidden
    sx={{
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 1,
      background:
        "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 60%), linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0) 22%)",
    }}
  />
);

const baseSx = {
  position: "relative",
  overflow: "hidden",
  cursor: "pointer",
  bgcolor: "#000",
} as const;

const sectionSx: Record<CoverVariant, object> = {
  home: { ...snapSectionSx, ...baseSx },
  page: {
    ...baseSx,
    height: { xs: "min(72svh, 620px)", md: "min(80svh, 840px)" },
    minHeight: 420,
  },
};

/**
 * One photo full-bleed, crossfading through the whole list, with a contact
 * strip of the list's photos above the byline to jump between them.
 */
export const FilmstripCover: React.FC<CoverProps> = (props) => {
  const variant = props.variant ?? "home";
  const strip = props.photos.slice(0, STRIP_MAX);
  const { slide, setSlide, reduce } = useListSlide(strip.length);
  return (
    <Box
      component="section"
      aria-label={`List: ${props.list.name}`}
      onClick={props.onOpen}
      sx={sectionSx[variant]}
    >
      <ListCrossfade
        photos={strip}
        slide={slide}
        reduce={reduce}
        label={props.list.name}
      />
      {scrim}
      <Masthead
        featured={props.featured}
        photoCount={props.photos.length}
        variant={variant}
      />
      <Headline {...props}>
        <Box sx={{ mb: { xs: 1, md: 2 } }}>
          <ListPhotoStrip photos={strip} slide={slide} onSelect={setSlide} />
        </Box>
      </Headline>
    </Box>
  );
};

interface BrowseListsData {
  browseUserLists?: { lists: FeaturedUserList[] } | null;
}

/**
 * The list section between the home covers: the featured list, or the
 * recent list with the most photos when none is featured, as a full-screen
 * cover with a contact strip of its photos.
 */
const FeaturedListHero: React.FC = () => {
  const navigate = useNavigate();
  const featured = useQuery<GetFeaturedItemsQueryData>(GET_FEATURED_ITEMS);
  const featuredList = featured.data?.featuredUserLists?.[0];
  const fallback = useQuery<BrowseListsData>(BROWSE_USER_LISTS, {
    variables: { page: 1, limit: 12 },
    skip: featured.loading || Boolean(featuredList),
  });

  const { list, photos } = React.useMemo(() => {
    const candidates = featuredList
      ? [featuredList]
      : (fallback.data?.browseUserLists?.lists ?? []);
    const best = candidates
      .map((l) => ({ list: l, photos: listPhotos(l) }))
      .sort((a, b) => b.photos.length - a.photos.length)[0];
    return best ?? { list: undefined, photos: [] as string[] };
  }, [featuredList, fallback.data]);

  if (!list || photos.length === 0) return null;

  return (
    <FilmstripCover
      list={list}
      featured={Boolean(featuredList)}
      photos={photos}
      onOpen={() => navigate(`/list/${list.id}`)}
    />
  );
};

export default FeaturedListHero;
