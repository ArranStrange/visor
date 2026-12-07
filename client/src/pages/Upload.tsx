import React from "react";
import { Box, ButtonBase, Container, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import TuneIcon from "@mui/icons-material/Tune";
import CameraRollIcon from "@mui/icons-material/CameraRoll";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PageHeader from "../components/ui/PageHeader";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

const options = [
  {
    value: "preset",
    title: "Share a preset",
    body: "A Lightroom .xmp file, plus a before and after photo so people can see what it does.",
    icon: TuneIcon,
    path: "/upload/preset",
  },
  {
    value: "filmsim",
    title: "Share a film sim recipe",
    body: "Your in-camera Fujifilm settings and a few sample photos shot with them.",
    icon: CameraRollIcon,
    path: "/upload/filmsim",
  },
] as const;

const Upload: React.FC = () => {
  useDocumentMeta({ title: "Upload" });
  const navigate = useNavigate();

  return (
    <Container maxWidth="lg" sx={{ py: 4, mb: 12 }}>
      <PageHeader
        title="Share your look"
        standfirst="Upload a preset or a film sim recipe for others to try."
      />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: { xs: 2, md: 3 },
        }}
      >
        {options.map(({ value, title, body, icon: Icon, path }) => (
          <ButtonBase
            key={value}
            onClick={() => navigate(path)}
            data-cy={`upload-${value}-button`}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "space-between",
              textAlign: "left",
              gap: 6,
              p: { xs: 3, md: 4 },
              minHeight: { xs: 220, md: 300 },
              borderRadius: 4,
              border: 1,
              borderColor: "divider",
              background:
                "radial-gradient(120% 90% at 0% 0%, rgba(255,255,255,0.06), rgba(255,255,255,0) 60%)",
              transition: "border-color .2s ease, background-color .2s ease",
              "&:hover": {
                borderColor: "text.secondary",
                bgcolor: "action.hover",
              },
              "&:hover .upload-arrow": { transform: "translateX(4px)" },
              "&:focus-visible": {
                outline: "2px solid",
                outlineColor: "text.primary",
                outlineOffset: 2,
              },
            }}
          >
            <Icon sx={{ fontSize: 36, color: "text.secondary" }} />
            <Box>
              <Typography
                component="h2"
                sx={{
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  fontSize: { xs: "1.75rem", md: "2.25rem" },
                  lineHeight: 1.05,
                  mb: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                }}
              >
                {title}
                <ArrowForwardIcon
                  className="upload-arrow"
                  sx={{ transition: "transform .2s ease" }}
                />
              </Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
                {body}
              </Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>
    </Container>
  );
};

export default Upload;
