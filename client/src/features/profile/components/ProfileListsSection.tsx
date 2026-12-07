import React from "react";
import { Box, Typography } from "@mui/material";
import ListCover from "@/features/lists/components/ListCover";
import { listCoverGridSx } from "@/features/lists/listCoverGrid";
import { sectionTitleSx } from "@/components/content/SampleImages";
import type { UserList } from "@/features/lists/types/lists";
import type {
  FilmSimSummary,
  PresetSummary,
  UserSummary,
} from "@/types/graphql";

export interface ProfileListsSectionProps {
  lists: UserList[];
  owner: UserSummary;
}

/** Someone's public lists, set as collection covers like the lists page. */
const ProfileListsSection: React.FC<ProfileListsSectionProps> = ({
  lists,
  owner,
}) => {
  const publicLists = lists.filter((list) => list.isPublic);
  if (publicLists.length === 0) return null;

  return (
    <Box component="section" sx={{ mt: { xs: 6, md: 8 } }}>
      <Typography component="h2" sx={{ ...sectionTitleSx, mb: 2.5 }}>
        Lists
      </Typography>
      <Box sx={listCoverGridSx}>
        {publicLists.map((list) => (
          <ListCover
            key={list.id}
            id={list.id}
            name={list.name}
            description={list.description}
            owner={owner}
            presets={(list.presets || []) as PresetSummary[]}
            filmSims={(list.filmSims || []) as FilmSimSummary[]}
          />
        ))}
      </Box>
    </Box>
  );
};

export default ProfileListsSection;
