import React from "react";
import { Avatar, Box, ButtonBase, Tooltip, Typography } from "@mui/material";
import AutoAwesomeMosaicOutlinedIcon from "@mui/icons-material/AutoAwesomeMosaicOutlined";
import { useNavigate } from "react-router-dom";
import { optimizeImageUrl } from "@/utils/cloudinary";
import { captionStyles, savePillStyles } from "@/theme/cardOverlays";

interface CardDetailsProps {
  title: string;
  /** "Preset" or "Film sim", shown beside the creator. */
  kind: string;
  creator?: { username: string; avatar?: string; id?: string };
  onSave: (e: React.MouseEvent) => void;
  /**
   * Where "More like this" goes: the search wall rebuilt around this look's
   * tag and type. Leave out to hide the button (a look with no tags).
   */
  moreLikeThisHref?: string;
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * What a grid card shows over its photo: a Save pill in the top corner and a
 * caption at the foot with the title, the creator and the type. Both stay
 * hidden until hover (see getCardHoverStyles), so the grid reads as a clean
 * wall of photos.
 */
const CardDetails: React.FC<CardDetailsProps> = ({
  title,
  kind,
  creator,
  onSave,
  moreLikeThisHref,
}) => {
  const navigate = useNavigate();

  return (
    <>
      <Box
        className="card-reveal"
        sx={{ ...savePillStyles, display: "flex", gap: 0.75 }}
      >
        {moreLikeThisHref && (
          <Tooltip title="More like this">
            <ButtonBase
              aria-label={`More like ${title}`}
              onClick={(e) => {
                stop(e);
                navigate(moreLikeThisHref);
                window.scrollTo({ top: 0 });
              }}
              onMouseDown={stop}
              onMouseUp={stop}
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                bgcolor: "rgba(0,0,0,0.55)",
                backdropFilter: "blur(6px)",
                color: "common.white",
                transition: "transform 0.15s ease, background-color 0.15s ease",
                "&:hover": {
                  transform: "scale(1.06)",
                  bgcolor: "rgba(0,0,0,0.75)",
                },
                "&:focus-visible": { outline: "2px solid", outlineOffset: 2 },
              }}
            >
              <AutoAwesomeMosaicOutlinedIcon sx={{ fontSize: 17 }} />
            </ButtonBase>
          </Tooltip>
        )}
        <ButtonBase
          aria-label={`Save ${title} to a list`}
          onClick={onSave}
          onMouseDown={stop}
          onMouseUp={stop}
          sx={{
            bgcolor: "common.white",
            color: "common.black",
            fontWeight: 700,
            fontSize: 13,
            lineHeight: 1,
            px: 1.75,
            py: 1,
            borderRadius: 99,
            boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
            transition: "transform 0.15s ease",
            "&:hover": { transform: "scale(1.04)" },
            "&:focus-visible": { outline: "2px solid", outlineOffset: 2 },
          }}
        >
          Save
        </ButtonBase>
      </Box>

      <Box className="card-caption" sx={captionStyles}>
        <Typography
          component="h3"
          sx={{
            m: 0,
            fontWeight: 600,
            fontSize: { xs: 13, sm: 16 },
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {title}
        </Typography>
        <Box
          className="card-caption-meta"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.75,
            mt: 0.5,
            fontSize: 12,
            color: "overlay.white",
            minWidth: 0,
          }}
        >
          {creator && (
            <Box
              component="span"
              role="link"
              tabIndex={0}
              onClick={(e) => {
                stop(e);
                if (creator.id) navigate(`/profile/${creator.id}`);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && creator.id) {
                  stop(e);
                  navigate(`/profile/${creator.id}`);
                }
              }}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                minWidth: 0,
                pointerEvents: "auto",
                cursor: "pointer",
                "&:hover .card-creator-name": { textDecoration: "underline" },
              }}
            >
              <Avatar
                src={optimizeImageUrl(creator.avatar, 60)}
                alt=""
                sx={{ width: 20, height: 20, fontSize: 10 }}
              >
                {creator.username.charAt(0).toUpperCase()}
              </Avatar>
              <Box
                component="span"
                className="card-creator-name"
                sx={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {creator.username}
              </Box>
            </Box>
          )}
          <Box component="span" sx={{ flex: "0 0 auto", opacity: 0.75 }}>
            {creator ? "· " : ""}
            {kind}
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default CardDetails;
