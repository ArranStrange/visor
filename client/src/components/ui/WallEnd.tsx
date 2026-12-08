import React from "react";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import ShuffleIcon from "@mui/icons-material/Shuffle";
import { useNavigate } from "react-router-dom";

interface WallEndProps {
  /** The search text, if any, so the ending can name it. */
  search?: string;
  /** Tags to wander off to next, most relevant first. */
  tags: string[];
  /** Offered when the wall is shuffled. */
  onShuffle?: () => void;
}

/**
 * The foot of a fully loaded wall: says plainly that this is everything,
 * then offers somewhere to go next instead of a dead stop.
 */
const WallEnd: React.FC<WallEndProps> = ({ search, tags, onShuffle }) => {
  const navigate = useNavigate();

  return (
    <Box
      component="footer"
      sx={{
        textAlign: "center",
        pt: { xs: 6, md: 8 },
        pb: { xs: 2, md: 4 },
        px: 2,
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 40,
          height: 2,
          borderRadius: 1,
          bgcolor: "divider",
          mx: "auto",
          mb: 3,
        }}
      />
      <Typography
        component="p"
        sx={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: "text.secondary",
          mb: 1,
        }}
      >
        The end of the wall
      </Typography>
      <Typography
        component="h2"
        sx={{
          fontSize: { xs: 22, md: 28 },
          fontWeight: 700,
          letterSpacing: "-0.02em",
          mb: 3,
        }}
      >
        {search ? (
          <>You&rsquo;ve seen everything for &ldquo;{search}&rdquo;</>
        ) : (
          <>You&rsquo;ve seen everything</>
        )}
      </Typography>

      {tags.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Keep exploring
          </Typography>
          <Stack
            direction="row"
            useFlexGap
            flexWrap="wrap"
            justifyContent="center"
            gap={1}
            sx={{ mb: 3, maxWidth: 560, mx: "auto" }}
          >
            {tags.map((tag) => (
              <Chip
                key={tag}
                label={tag}
                variant="outlined"
                onClick={() => {
                  navigate(`/search?tag=${encodeURIComponent(tag)}`);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ))}
          </Stack>
        </>
      )}

      {onShuffle && (
        <Button
          variant="outlined"
          startIcon={<ShuffleIcon />}
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            onShuffle();
          }}
          sx={{ borderRadius: 99 }}
        >
          Shuffle again
        </Button>
      )}
    </Box>
  );
};

export default WallEnd;
