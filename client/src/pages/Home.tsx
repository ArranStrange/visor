import React from "react";
import { Box, Button, Container, Typography } from "@mui/material";
import { useQuery } from "@apollo/client";
import { Link as RouterLink } from "react-router-dom";
import FeaturedHeroSection from "../components/ui/FeaturedHeroSection";
import FeaturedListHero from "../components/ui/FeaturedListHero";
import FeaturedPhotoBackground from "../components/ui/FeaturedPhotoBackground";
import SearchHero from "../components/ui/SearchHero";
import ContentGridLoader from "../components/ui/ContentGridLoader";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import {
  GET_FEATURED_ITEMS,
  type GetFeaturedItemsQueryData,
} from "../graphql/featured";

const HomePage: React.FC = () => {
  // Reset the tab title that the previous page set.
  useDocumentMeta({ title: "VISOR" });
  // Same query the featured sections use, so this reads from the cache.
  const { data, loading } =
    useQuery<GetFeaturedItemsQueryData>(GET_FEATURED_ITEMS);
  const nothingFeatured =
    !loading &&
    !data?.featuredPreset?.presets?.length &&
    !data?.featuredFilmSim?.filmSims?.length &&
    !data?.featuredUserLists?.length;

  return (
    <Box>
      <Box
        sx={{
          minHeight: "90vh",
          display: "flex",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <FeaturedPhotoBackground />
        <SearchHero />
      </Box>

      <Box sx={{ my: { xs: 2, md: 2 } }}>
        <FeaturedHeroSection type="filmsim" />
      </Box>

      <Box sx={{ my: { xs: 2, md: 2 } }}>
        <FeaturedListHero />
      </Box>

      <Box sx={{ my: { xs: 2, md: 2 } }}>
        <FeaturedHeroSection type="preset" />
      </Box>

      {/* With nothing featured the page would end at the hero; show the
          latest uploads so there is always somewhere to go. */}
      {nothingFeatured && (
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 2,
            }}
          >
            <Typography variant="h5" component="h2">
              Latest presets &amp; film sims
            </Typography>
            <Button
              component={RouterLink}
              to="/search"
              variant="outlined"
              size="small"
            >
              Browse all
            </Button>
          </Box>
          <ContentGridLoader contentType="all" />
        </Container>
      )}
    </Box>
  );
};

export default HomePage;
