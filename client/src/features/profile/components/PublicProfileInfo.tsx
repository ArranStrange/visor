import React, { useState } from "react";
import { Box, Button, IconButton, Tooltip, Typography } from "@mui/material";
import InstagramIcon from "@mui/icons-material/Instagram";
import IosShareIcon from "@mui/icons-material/IosShare";
import { pageTitleSx } from "@/components/ui/PageHeader";
import { pluralize } from "@/utils/pluralize";

export interface PublicProfileInfoProps {
  username: string;
  bio?: string;
  instagram?: string;
  cameras?: string[];
  presetCount: number;
  filmSimCount: number;
  likeCount: number;
  isOwnProfile: boolean;
  isEditing?: boolean;
  onEdit: () => void;
  onShare: () => void;
}

/**
 * The name, a line of counts (zeros left out), cameras on one line and the
 * bio, all set left like the opening of a feature.
 */
const PublicProfileInfo: React.FC<PublicProfileInfoProps> = ({
  username,
  bio,
  instagram,
  cameras,
  presetCount,
  filmSimCount,
  likeCount,
  isOwnProfile,
  isEditing = false,
  onEdit,
  onShare,
}) => {
  const [bioExpanded, setBioExpanded] = useState(false);
  const [bioClipped, setBioClipped] = useState(false);
  const bioRef = React.useRef<HTMLElement>(null);
  // Offer "More" only when the clamp actually cuts the bio off.
  React.useLayoutEffect(() => {
    const el = bioRef.current;
    if (!el || bioExpanded) return;
    const check = () => setBioClipped(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [bio, bioExpanded]);
  const handle = instagram?.replace(/^@/, "");
  const stats = [
    presetCount && pluralize(presetCount, "preset"),
    filmSimCount && pluralize(filmSimCount, "film sim"),
    likeCount && pluralize(likeCount, "like"),
  ].filter(Boolean) as string[];

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          columnGap: 2,
          rowGap: 1,
        }}
      >
        <Typography component="h1" sx={{ ...pageTitleSx, m: 0, minWidth: 0, overflowWrap: "anywhere" }}>
          {username}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {isOwnProfile && !isEditing && (
            <Button
              variant="outlined"
              onClick={onEdit}
              sx={{ borderRadius: 999, px: 2.25, height: 36 }}
            >
              Edit profile
            </Button>
          )}
          <Tooltip title="Share profile">
            <IconButton
              onClick={onShare}
              aria-label="Share profile"
              sx={{ border: 1, borderColor: "divider", width: 36, height: 36 }}
            >
              <IosShareIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {(stats.length > 0 || handle) && (
        <Box
          sx={{
            mt: 1,
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            columnGap: 1,
            color: "text.secondary",
            fontSize: "0.9375rem",
          }}
        >
          {stats.length > 0 && <span>{stats.join(" · ")}</span>}
          {stats.length > 0 && handle && <span aria-hidden>·</span>}
          {handle && (
            <Box
              component="a"
              href={`https://instagram.com/${handle}`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                color: "inherit",
                textDecoration: "none",
                "&:hover": { color: "text.primary" },
              }}
            >
              <InstagramIcon sx={{ fontSize: 17 }} />@{handle}
            </Box>
          )}
        </Box>
      )}

      {cameras && cameras.length > 0 && (
        <Typography
          sx={{
            mt: 0.5,
            color: "text.secondary",
            fontSize: "0.9375rem",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={cameras.join(", ")}
        >
          Shoots on{" "}
          <Box component="span" sx={{ color: "text.primary" }}>
            {cameras.map((c) => c.replace(/^Fujifilm\s+/i, "")).join(", ")}
          </Box>
        </Typography>
      )}

      {bio && (
        <Box sx={{ mt: 2, maxWidth: "62ch" }}>
          <Typography
            ref={bioRef}
            sx={{
              fontSize: { xs: "1rem", md: "1.0625rem" },
              lineHeight: 1.6,
              whiteSpace: "pre-line",
              ...(!bioExpanded && {
                display: "-webkit-box",
                WebkitLineClamp: { xs: 3, md: 5 },
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }),
            }}
          >
            {bio}
          </Typography>
          {(bioClipped || bioExpanded) && (
            <Button
              size="small"
              onClick={() => setBioExpanded((v) => !v)}
              sx={{ p: 0, mt: 0.5, minWidth: 0, color: "text.secondary" }}
            >
              {bioExpanded ? "Less" : "More"}
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
};

export default PublicProfileInfo;
