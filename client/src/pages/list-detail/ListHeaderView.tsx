import React from "react";
import { Avatar, Box, Button, Chip, Typography } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/ui/PageHeader";
import ListMosaic from "@/features/lists/components/ListMosaic";
import { optimizeImageUrl } from "@/utils/cloudinary";
import { pluralize } from "@/utils/pluralize";

interface ListHeaderViewProps {
  name: string;
  description?: string | null;
  isPublic: boolean;
  isOwner: boolean;
  owner?: { id: string; username: string; avatar?: string | null };
  images: string[];
  presetCount: number;
  filmSimCount: number;
  onStartEdit: () => void;
  /**
   * The page opens with the photo cover, which already carries the title
   * and byline: show only the standfirst, counts and actions.
   */
  belowOpener?: boolean;
}

/**
 * A list's opener: its photos as a wide mosaic, then the name set large
 * with the curator's byline, like the opening spread of a photo book.
 */
const ListHeaderView: React.FC<ListHeaderViewProps> = ({
  name,
  description,
  isPublic,
  isOwner,
  owner,
  images,
  presetCount,
  filmSimCount,
  onStartEdit,
  belowOpener = false,
}) => {
  const navigate = useNavigate();
  const counts = [
    presetCount ? pluralize(presetCount, "preset") : null,
    filmSimCount ? pluralize(filmSimCount, "film sim") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const actions = (
    <>
      <Chip
        label={isPublic ? "Public" : "Private"}
        size="small"
        variant="outlined"
      />
      {isOwner && (
        <Button
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={onStartEdit}
          sx={{ borderRadius: 999 }}
        >
          Edit list
        </Button>
      )}
    </>
  );

  if (belowOpener) {
    return (
      <Box
        component="header"
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
          pb: { xs: 3, md: 4 },
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {description && (
            <Typography
              sx={{
                fontSize: { xs: "1.0625rem", md: "1.25rem" },
                lineHeight: 1.5,
                maxWidth: 720,
                mb: 0.75,
              }}
            >
              {description}
            </Typography>
          )}
          {counts && (
            <Typography sx={{ color: "text.secondary", fontSize: "0.875rem" }}>
              {counts}
            </Typography>
          )}
        </Box>
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1.5, flexShrink: 0 }}
        >
          {actions}
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      {images.length > 0 && (
        <ListMosaic
          wide
          images={images}
          name={name}
          sx={{
            aspectRatio: { xs: "4 / 3", sm: "16 / 9", md: "21 / 9" },
            borderRadius: 1,
            mb: { xs: 3, md: 4 },
          }}
        />
      )}
      <PageHeader
        mb={0}
        kicker={
          owner && (
            <Box
              component="button"
              type="button"
              onClick={() => navigate(`/profile/${owner.id}`)}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                p: 0,
                border: 0,
                bgcolor: "transparent",
                color: "inherit",
                font: "inherit",
                cursor: "pointer",
                "&:hover": { color: "text.primary" },
              }}
            >
              <Avatar
                src={optimizeImageUrl(owner.avatar, 100)}
                alt=""
                sx={{ width: 24, height: 24, fontSize: 12 }}
              >
                {owner.username.charAt(0).toUpperCase()}
              </Avatar>
              A list by {owner.username}
              {counts && ` · ${counts}`}
            </Box>
          )
        }
        title={name}
        standfirst={description || undefined}
        actions={actions}
      />
    </Box>
  );
};

export default ListHeaderView;
