import React from "react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { discussionTitle } from "@/features/discussions/utils/discussionTitle";
import { Container, Box } from "@mui/material";
import { useQuery, useMutation } from "@apollo/client";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  GET_DISCUSSION,
  CREATE_REPLY,
  UPDATE_REPLY,
  DELETE_REPLY,
  type CreateReplyMutationData,
  type CreateReplyMutationVariables,
  type DeleteReplyMutationData,
  type DeleteReplyMutationVariables,
  type GetDiscussionQueryData,
  type GetDiscussionQueryVariables,
  type UpdateReplyMutationData,
  type UpdateReplyMutationVariables,
} from "@/features/discussions/graphql/discussions";
import { useDiscussionOperations } from "@/features/discussions/hooks/useDiscussionOperations";
import DiscussionHeader from "./DiscussionHeader";
import PostsSection from "./PostsSection";
import DiscussionLoading from "./DiscussionLoading";
import DiscussionLoadError from "./DiscussionLoadError";
import DiscussionNotFound from "./DiscussionNotFound";

const DiscussionDetail: React.FC = () => {
  const { discussionId: routeDiscussionId } = useParams<{
    discussionId: string;
  }>();
  const discussionId = routeDiscussionId ?? "";
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    loading: discussionLoading,
    error: discussionError,
    data: discussionData,
  } = useQuery<GetDiscussionQueryData, GetDiscussionQueryVariables>(
    GET_DISCUSSION,
    {
      variables: { id: discussionId },
      skip: !discussionId || discussionId === "new",
      errorPolicy: "all",
    }
  );

  const discussion = discussionData?.getDiscussion;
  useDocumentMeta({
    title: discussion ? discussionTitle(discussion.title) : "Discussion",
  });

  const itemType: "preset" | "filmsim" =
    discussion?.linkedTo?.type === "FILMSIM" ? "filmsim" : "preset";
  const itemId = discussion?.linkedTo?.refId || "";
  const itemTitle = discussion?.title || "";

  const { handleCreatePost, handleEdit, handleDelete } =
    useDiscussionOperations(itemId, itemType, itemTitle, discussion ?? null, {
      query: GET_DISCUSSION,
      variables: { id: discussionId },
    });

  const [createReply] = useMutation<
    CreateReplyMutationData,
    CreateReplyMutationVariables
  >(CREATE_REPLY, {
    refetchQueries: [
      { query: GET_DISCUSSION, variables: { id: discussionId } },
    ],
  });

  const [updateReply] = useMutation<
    UpdateReplyMutationData,
    UpdateReplyMutationVariables
  >(UPDATE_REPLY, {
    refetchQueries: [
      { query: GET_DISCUSSION, variables: { id: discussionId } },
    ],
  });

  const [deleteReply] = useMutation<
    DeleteReplyMutationData,
    DeleteReplyMutationVariables
  >(DELETE_REPLY, {
    refetchQueries: [
      { query: GET_DISCUSSION, variables: { id: discussionId } },
    ],
  });

  if (discussionLoading && !discussion) {
    return <DiscussionLoading />;
  }

  if (discussionError) {
    return <DiscussionLoadError error={discussionError} />;
  }

  if (!discussion) {
    return (
      <DiscussionNotFound discussionId={discussionId} error={discussionError} />
    );
  }

  const loadedDiscussion = discussion;
  const linkedImage = getLinkedImage();

  return (
    <Container maxWidth="lg" sx={{ mb: 12 }}>
      <Box py={{ xs: 2, md: 4 }}>
        <DiscussionHeader
          discussion={discussion}
          linkedImage={linkedImage}
          onBackToDiscussions={handleBackToDiscussions}
          onNavigateToLinkedItem={handleNavigateToLinkedItem}
        />
        <PostsSection
          discussion={discussion}
          showComposer={!!user}
          onCreatePost={handleCreatePost}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onReply={handleReply}
          onEditReply={handleEditReply}
          onDeleteReply={handleDeleteReply}
        />
      </Box>
    </Container>
  );

  function getLinkedImage(): string | null {
    if (
      loadedDiscussion.linkedTo.type === "PRESET" &&
      loadedDiscussion.linkedTo.preset?.afterImage?.url
    ) {
      return loadedDiscussion.linkedTo.preset.afterImage.url;
    }
    if (
      loadedDiscussion.linkedTo.type === "FILMSIM" &&
      loadedDiscussion.linkedTo.filmSim?.sampleImages?.[0]?.url
    ) {
      return loadedDiscussion.linkedTo.filmSim.sampleImages[0].url;
    }
    return null;
  }

  function handleBackToDiscussions(e: React.MouseEvent) {
    e.preventDefault();
    navigate("/discussions");
  }

  function handleNavigateToLinkedItem() {
    const path =
      loadedDiscussion.linkedTo.type === "PRESET"
        ? `/preset/${loadedDiscussion.linkedTo.preset?.slug}`
        : `/filmsim/${loadedDiscussion.linkedTo.filmSim?.slug}`;
    navigate(path);
  }

  async function handleReply(postIndex: number, content: string) {
    try {
      await createReply({
        variables: {
          input: {
            discussionId,
            postIndex,
            content: content.trim(),
          },
        },
      });
    } catch (error) {
      console.error("Failed to create reply:", error);
    }
  }

  async function handleEditReply(
    postIndex: number,
    replyIndex: number,
    content: string
  ) {
    try {
      await updateReply({
        variables: {
          input: {
            discussionId,
            postIndex,
            replyIndex,
            content: content.trim(),
          },
        },
      });
    } catch (error) {
      console.error("Failed to update reply:", error);
    }
  }

  async function handleDeleteReply(postIndex: number, replyIndex: number) {
    try {
      await deleteReply({
        variables: {
          discussionId,
          postIndex,
          replyIndex,
        },
      });
    } catch (error) {
      console.error("Failed to delete reply:", error);
    }
  }
};

export default DiscussionDetail;
