import { useState } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import { useMutation } from "@apollo/client";
import {
  UPDATE_FILMSIM,
  SET_FILMSIM_PREVIEW_LINK,
} from "@/features/film-sims/graphql/filmSims";
import {
  UPDATE_PRESET,
  SET_PRESET_PREVIEW_LINK,
} from "@/features/presets/graphql/presets";

export interface DraftCheck {
  label: string;
  done: boolean;
}

interface DraftBannerProps {
  kind: "filmsim" | "preset";
  id: string;
  slug: string;
  /** What a good published recipe has; the missing ones are flagged. */
  checks: DraftCheck[];
  /** The live preview token, or null when the link is off. */
  previewToken?: string | null;
  /** Re-reads the page after a change. */
  onChanged?: () => void;
}

const MUTATIONS = {
  filmsim: {
    update: UPDATE_FILMSIM,
    preview: SET_FILMSIM_PREVIEW_LINK,
    path: "filmsim",
  },
  preset: {
    update: UPDATE_PRESET,
    preview: SET_PRESET_PREVIEW_LINK,
    path: "preset",
  },
} as const;

/** "a photo", "a photo and tags", "a photo, tags and a description". */
const listOf = (items: string[]) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * Shown to a draft's creator: nobody else can see the recipe until it's
 * published. A checklist of what's missing, Publish (which asks first if
 * anything is), and a private preview link to show it to someone early.
 */
export default function DraftBanner({
  kind,
  id,
  slug,
  checks,
  previewToken,
  onChanged,
}: DraftBannerProps) {
  const { update, preview, path } = MUTATIONS[kind];
  const [failed, setFailed] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);

  const [publish, { loading: publishing }] = useMutation(update, {
    variables: { id, input: { isPublic: true } },
    onCompleted: () => onChanged?.(),
    onError: () =>
      setFailed("This draft couldn't be published. Please try again."),
  });
  const [setLink, { loading: linking }] = useMutation(preview, {
    onCompleted: () => onChanged?.(),
    onError: () =>
      setFailed("The preview link couldn't be changed. Please try again."),
  });

  const missing = checks
    .filter((check) => !check.done)
    .map((c) => c.label.toLowerCase());
  const link = previewToken
    ? `${window.location.origin}/${path}/${slug}?preview=${previewToken}`
    : null;

  const onPublish = () => {
    setFailed(null);
    if (missing.length && !confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    publish();
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Alert
      severity={failed ? "error" : "info"}
      icon={false}
      data-testid="draft-banner"
      sx={{ mb: 3, "& .MuiAlert-message": { width: "100%" } }}
    >
      <Typography sx={{ fontWeight: 600, mb: 1 }}>
        {failed ?? "Draft — only you can see this"}
      </Typography>

      <Stack
        direction="row"
        flexWrap="wrap"
        columnGap={2}
        rowGap={0.5}
        sx={{ mb: 1.5 }}
      >
        {checks.map((check) => (
          <Box
            key={check.label}
            data-done={check.done}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              fontSize: 14,
              opacity: check.done ? 1 : 0.75,
            }}
          >
            {check.done ? (
              <CheckIcon sx={{ fontSize: 16 }} />
            ) : (
              <RadioButtonUncheckedIcon sx={{ fontSize: 14 }} />
            )}
            {check.label}
          </Box>
        ))}
      </Stack>

      {confirming && (
        <Typography sx={{ fontSize: 14, mb: 1 }}>
          Publish without {listOf(missing)}? You can add them afterwards.
        </Typography>
      )}

      <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
        <Button
          size="small"
          variant="contained"
          disabled={publishing}
          onClick={onPublish}
        >
          {publishing
            ? "Publishing…"
            : confirming
              ? "Publish anyway"
              : "Publish"}
        </Button>
        {confirming && (
          <Button
            size="small"
            color="inherit"
            onClick={() => setConfirming(false)}
          >
            Not yet
          </Button>
        )}
        {!confirming &&
          (link ? (
            <>
              <Button size="small" color="inherit" onClick={copy}>
                {copied ? "Link copied" : "Copy preview link"}
              </Button>
              <Button
                size="small"
                color="inherit"
                disabled={linking}
                onClick={() => {
                  setCopied(false);
                  setLink({ variables: { id, enabled: false } });
                }}
              >
                Turn off link
              </Button>
            </>
          ) : (
            <Button
              size="small"
              color="inherit"
              disabled={linking}
              onClick={() => setLink({ variables: { id, enabled: true } })}
            >
              Share a preview
            </Button>
          ))}
      </Stack>
      {link && !confirming && (
        <Typography sx={{ fontSize: 12, opacity: 0.75, mt: 1 }}>
          Anyone with the link can view this draft until you turn it off or
          publish.
        </Typography>
      )}
    </Alert>
  );
}
