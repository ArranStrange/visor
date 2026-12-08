import React from "react";
import { Box } from "@mui/material";
import FeaturedHeroSection from "../components/ui/FeaturedHeroSection";
import FeaturedListHero from "../components/ui/FeaturedListHero";
import FeaturedPhotoBackground from "../components/ui/FeaturedPhotoBackground";
import HomeDiscussionQuote from "../components/ui/HomeDiscussionQuote";
import SearchHero from "../components/ui/SearchHero";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { useHomeScrollSnap } from "../hooks/useHomeScrollSnap";

const HomePage: React.FC = () => {
  // Reset the tab title that the previous page set.
  useDocumentMeta({ title: "VISOR" });
  // Each section fills the screen, and scrolling always lands on a whole one.
  useHomeScrollSnap();

  return (
    <Box>
      <Box
        sx={{
          // Fills the screen below the site header. It snaps by its bottom
          // edge, so the snap point is the very top of the page and the
          // header stays in view there.
          // The site header is 56px on phones and 64px from sm up.
          height: { xs: "calc(100svh - 56px)", sm: "calc(100svh - 64px)" },
          scrollSnapAlign: "end",
          display: "flex",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <FeaturedPhotoBackground />
        <SearchHero />
      </Box>

      {/* Full-screen covers, with a list spread and a pull-quote between
          them. Each falls back to popular or recent work, and renders
          nothing if there is none. */}
      <FeaturedHeroSection type="filmsim" />
      <FeaturedListHero />
      <FeaturedHeroSection type="preset" />
      <HomeDiscussionQuote />
    </Box>
  );
};

export default HomePage;
