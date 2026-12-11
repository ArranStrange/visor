import React from "react";
import { useMutation } from "@apollo/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { FEATURE_LIST, UNFEATURE_LIST } from "@/features/lists/graphql/lists";
import type {
  FilmSimSummary,
  PresetSummary,
  UserSummary,
} from "@/types/graphql";
import ListCover, {
  type ListCoverSize,
} from "@/features/lists/components/ListCover";
import type { ListCameraFit } from "@/features/lists/cameraFit";

interface CachedList extends Record<string, unknown> {
  id: string;
  isFeatured?: boolean;
}

interface BrowseListsCache {
  lists?: CachedList[];
}

type RootListCache = {
  browseUserLists: BrowseListsCache;
  getUserLists: CachedList[];
};

interface ListRowProps {
  id: string;
  name: string;
  description?: string;
  owner: UserSummary;
  isFeatured?: boolean;
  presets: PresetSummary[];
  filmSims: FilmSimSummary[];
  size?: ListCoverSize;
  fit?: ListCameraFit | null;
  fitCameras?: string;
}

/** A list as a collection cover, with the admin feature toggle wired up. */
const ListRow: React.FC<ListRowProps> = ({
  id,
  name,
  description,
  owner,
  presets,
  filmSims,
  isFeatured,
  size,
  fit,
  fitCameras,
}) => {
  const isAdmin = useIsAdmin();
  const [featureList] = useMutation(FEATURE_LIST, {
    optimisticResponse: {
      featureUserList: { __typename: "UserList", id, isFeatured: true },
    },
  });
  const [unfeatureList] = useMutation(UNFEATURE_LIST, {
    optimisticResponse: {
      unfeatureUserList: { __typename: "UserList", id, isFeatured: false },
    },
  });

  const handleToggleFeatured = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (isFeatured) {
        await unfeatureList({
          variables: { id },
          update: (cache, { data }) => {
            const updated = data?.unfeatureUserList;
            if (!updated) return;
            cache.modify<RootListCache>({
              fields: {
                browseUserLists(existing, { isReference }) {
                  if (isReference(existing) || !existing.lists) return existing;
                  const lists = existing.lists.map((list) =>
                    list.id === id ? { ...list, isFeatured: false } : list
                  );
                  return { ...existing, lists };
                },
                getUserLists(existing, { isReference, readField }) {
                  return existing.map((list) => {
                    const listId = isReference(list)
                      ? readField<string>("id", list)
                      : list.id;
                    return listId === id
                      ? { ...list, isFeatured: false }
                      : list;
                  });
                },
              },
            });
          },
          refetchQueries: ["BrowseUserLists", "GetUserLists"],
          awaitRefetchQueries: true,
        });
      } else {
        await featureList({
          variables: { id },
          update: (cache, { data }) => {
            const updated = data?.featureUserList;
            if (!updated) return;
            cache.modify<RootListCache>({
              fields: {
                browseUserLists(existing, { isReference }) {
                  if (isReference(existing) || !existing.lists) return existing;
                  // Unfeature all other lists, feature this one
                  const lists = existing.lists.map((list) =>
                    list.id === id
                      ? { ...list, isFeatured: true }
                      : { ...list, isFeatured: false }
                  );
                  return { ...existing, lists };
                },
                getUserLists(existing, { isReference, readField }) {
                  // Unfeature all other lists, feature this one
                  return existing.map((list) => {
                    const listId = isReference(list)
                      ? readField<string>("id", list)
                      : list.id;
                    return listId === id
                      ? { ...list, isFeatured: true }
                      : { ...list, isFeatured: false };
                  });
                },
              },
            });
          },
          refetchQueries: ["BrowseUserLists", "GetUserLists"],
          awaitRefetchQueries: true,
        });
      }
    } catch (err) {
      console.error("Error toggling featured state:", err);
    }
  };
  return (
    <ListCover
      id={id}
      name={name}
      description={description}
      owner={owner}
      presets={presets}
      filmSims={filmSims}
      isFeatured={isFeatured}
      size={size}
      fit={fit}
      fitCameras={fitCameras}
      onToggleFeatured={isAdmin ? handleToggleFeatured : undefined}
    />
  );
};

export default ListRow;
