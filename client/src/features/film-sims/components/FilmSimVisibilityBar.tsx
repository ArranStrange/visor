import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";
import {
  PUBLISH_FILM_SIM,
  UNPUBLISH_FILM_SIM,
  MY_FILM_SIM_DRAFTS,
  type SetFilmSimPublishedMutationData,
} from "@/features/film-sims/graphql/filmSims";
import { getErrorMessage } from "@/utils/errorHandling";

interface FilmSimVisibilityBarProps {
  filmSimId: string;
  isPublic: boolean;
  hasSampleImages: boolean;
  /** Viewer is the creator; an admin sees the controls with admin wording. */
  isOwner: boolean;
  onChanged: () => void;
}

/**
 * Draft / published controls, shown to the creator and admins only. A draft
 * can be published once it has a sample image; anything published can be
 * moved back to draft.
 */
const FilmSimVisibilityBar: React.FC<FilmSimVisibilityBarProps> = ({
  filmSimId,
  isPublic,
  hasSampleImages,
  isOwner,
  onChanged,
}) => {
  const [error, setError] = useState<string | null>(null);
  const options = {
    variables: { id: filmSimId },
    refetchQueries: [{ query: MY_FILM_SIM_DRAFTS }],
  };
  const [publish, publishState] =
    useMutation<SetFilmSimPublishedMutationData>(PUBLISH_FILM_SIM, options);
  const [unpublish, unpublishState] =
    useMutation<SetFilmSimPublishedMutationData>(UNPUBLISH_FILM_SIM, options);
  const busy = publishState.loading || unpublishState.loading;

  const run = async (action: typeof publish) => {
    setError(null);
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (isPublic) {
    return (
      <Box
        sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 1, mt: 1 }}
      >
        {error && (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        )}
        <Button
          size="small"
          color="inherit"
          disabled={busy}
          onClick={() => run(unpublish)}
          data-cy="film-sim-unpublish-button"
        >
          Move to drafts
        </Button>
      </Box>
    );
  }

  return (
    <Alert
      severity="info"
      sx={{ mt: 2 }}
      data-cy="film-sim-draft-banner"
      action={
        <Button
          color="inherit"
          size="small"
          variant="outlined"
          disabled={busy || !hasSampleImages}
          onClick={() => run(publish)}
          startIcon={busy ? <CircularProgress size={14} /> : null}
          data-cy="film-sim-publish-button"
        >
          Publish
        </Button>
      }
    >
      <strong>Draft.</strong>{" "}
      {isOwner
        ? "Only you can see this. You can still add it to your wallet."
        : "Only the creator and admins can see this."}{" "}
      {!hasSampleImages && "Add a sample image to publish it."}
      {error && (
        <Typography variant="body2" color="error" sx={{ mt: 0.5 }}>
          {error}
        </Typography>
      )}
    </Alert>
  );
};

export default FilmSimVisibilityBar;
