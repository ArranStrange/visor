import React from "react";
import { Avatar, Box, Button, Chip } from "@mui/material";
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
}) => {
  const navigate = useNavigate();
  const counts = [
    presetCount ? pluralize(presetCount, "preset") : null,
    filmSimCount ? pluralize(filmSimCount, "film sim") : null,
  ]
    .filter(Boolean)
    .join(" · ");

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
        actions={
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
        }
      />
    </Box>
  );
};

export default ListHeaderView;
