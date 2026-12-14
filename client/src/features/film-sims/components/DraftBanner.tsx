import { useState } from "react";
import { Alert, Button } from "@mui/material";
import { useMutation } from "@apollo/client";
import { UPDATE_FILMSIM } from "../graphql/filmSims";

interface DraftBannerProps {
  filmSimId: string;
  /** Re-reads the page once the recipe is public. */
  onPublished?: () => void;
}

/**
 * Shown to a draft's creator: nobody else can see the recipe until it is
 * published. Publishing flips isPublic, so it joins the public grid,
 * profile and other people's view of any list it's in.
 */
export default function DraftBanner({
  filmSimId,
  onPublished,
}: DraftBannerProps) {
  const [failed, setFailed] = useState(false);
  const [publish, { loading }] = useMutation(UPDATE_FILMSIM, {
    variables: { id: filmSimId, input: { isPublic: true } },
    onCompleted: () => onPublished?.(),
    onError: () => setFailed(true),
  });

  return (
    <Alert
      severity={failed ? "error" : "info"}
      sx={{ mb: 3, alignItems: "center" }}
      action={
        <Button
          color="inherit"
          size="small"
          disabled={loading}
          onClick={() => {
            setFailed(false);
            publish();
          }}
        >
          {loading ? "Publishing…" : "Publish"}
        </Button>
      }
    >
      {failed
        ? "This draft couldn't be published. Please try again."
        : "Draft — only you can see this recipe. Add photos, then publish it when it's ready."}
    </Alert>
  );
}
