import React from "react";
import { Box, Typography } from "@mui/material";
import ContentTypeToggle from "@/components/ui/ContentTypeToggle";
import ContentGridLoader from "@/components/ui/ContentGridLoader";
import { sectionTitleSx } from "@/components/content/SampleImages";
import { useContentType } from "@/context/ContentTypeFilter";
import type { UserUploadFilmSim, UserUploadPreset } from "@/features/auth/graphql/users";

type ContentItem =
  | { type: "preset"; data: UserUploadPreset }
  | {
      type: "film";
      data: UserUploadFilmSim & { title: string; thumbnail: string };
    };

export interface ProfileUploadsGridProps {
  presets: UserUploadPreset[];
  filmSims: UserUploadFilmSim[];
  emptyStateMessage: string;
  heading?: string;
  /** A button under the empty message, e.g. a link to upload. */
  emptyAction?: React.ReactNode;
}

const ProfileUploadsGrid: React.FC<ProfileUploadsGridProps> = ({
  presets,
  filmSims,
  emptyStateMessage,
  heading = "Work",
  emptyAction,
}) => {
  const { contentType } = useContentType();
  const filteredContent = buildFilteredContent(presets, filmSims, contentType);

  return (
    <Box component="section" sx={{ mt: { xs: 5, md: 7 } }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          mb: 2.5,
        }}
      >
        <Typography component="h2" sx={{ ...sectionTitleSx, m: 0 }}>
          {heading}
        </Typography>
        {presets.length > 0 && filmSims.length > 0 && (
          <ContentTypeToggle compact />
        )}
      </Box>

      {filteredContent.length > 0 ? (
        <ContentGridLoader
          contentType={contentType}
          customData={filteredContent}
        />
      ) : (
        <Box
          sx={{
            py: 6,
            px: 3,
            border: 1,
            borderStyle: "dashed",
            borderColor: "divider",
            borderRadius: 1,
            textAlign: "center",
            color: "text.secondary",
          }}
        >
          <Typography>{emptyStateMessage}</Typography>
          {emptyAction && <Box sx={{ mt: 2 }}>{emptyAction}</Box>}
        </Box>
      )}
    </Box>
  );
};

function buildFilteredContent(
  presets: UserUploadPreset[],
  filmSims: UserUploadFilmSim[],
  contentType: "all" | "presets" | "films"
): ContentItem[] {
  const allContent: ContentItem[] = [
    ...presets.map((preset) => ({ type: "preset" as const, data: preset })),
    ...filmSims.map((filmSim) => ({
      type: "film" as const,
      data: {
        ...filmSim,
        title: filmSim.name,
        thumbnail: filmSim.sampleImages?.[0]?.url || "",
        tags: filmSim.tags || [],
      },
    })),
  ];

  return allContent.filter((item) => {
    if (contentType === "all") return true;
    if (contentType === "presets") return item.type === "preset";
    if (contentType === "films") return item.type === "film";
    return true;
  });
}

export default ProfileUploadsGrid;
