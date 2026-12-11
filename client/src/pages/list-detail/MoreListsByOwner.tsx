import React from "react";
import { Box, Typography } from "@mui/material";
import { useQuery } from "@apollo/client";
import { BROWSE_USER_LISTS } from "@/features/lists/graphql/lists";
import ListCover from "@/features/lists/components/ListCover";
import type { FeaturedUserList } from "../../graphql/featured";

/** At most this many other lists, one row of covers. */
const SHOWN = 3;

interface MoreListsByOwnerProps {
  listId: string;
  owner: { id: string; username: string };
}

interface OwnerListsData {
  browseUserLists?: { lists: FeaturedUserList[] } | null;
}

/**
 * The end of a list's page: the curator's other public lists as a row of
 * covers, so the trail doesn't stop at the byline. Nothing when they have
 * no others.
 */
const MoreListsByOwner: React.FC<MoreListsByOwnerProps> = ({
  listId,
  owner,
}) => {
  const { data } = useQuery<OwnerListsData>(BROWSE_USER_LISTS, {
    variables: { ownerId: owner.id, page: 1, limit: SHOWN + 1 },
  });
  const others = (data?.browseUserLists?.lists ?? [])
    .filter((l) => l.id !== listId)
    .slice(0, SHOWN);
  if (others.length === 0) return null;

  return (
    <Box
      component="section"
      aria-labelledby="more-lists-by-owner"
      sx={{ mt: { xs: 8, md: 10 }, pt: { xs: 4, md: 5 }, borderTop: 1, borderColor: "divider" }}
    >
      <Typography
        id="more-lists-by-owner"
        component="h2"
        sx={{
          fontWeight: 800,
          letterSpacing: "-0.03em",
          lineHeight: 1.05,
          fontSize: { xs: "1.625rem", md: "2.125rem" },
          mb: { xs: 3, md: 4 },
        }}
      >
        More lists by {owner.username}
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0,1fr)",
            sm: "repeat(2, minmax(0,1fr))",
            lg: `repeat(${SHOWN}, minmax(0,1fr))`,
          },
          columnGap: { xs: 2, md: 3 },
          rowGap: { xs: 4, md: 6 },
        }}
      >
        {others.map((list) => (
          <ListCover
            key={list.id}
            id={list.id}
            name={list.name}
            description={list.description}
            owner={list.owner}
            presets={list.presets ?? []}
            filmSims={list.filmSims ?? []}
          />
        ))}
      </Box>
    </Box>
  );
};

export default MoreListsByOwner;
