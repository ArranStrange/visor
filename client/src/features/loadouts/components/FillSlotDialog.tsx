import React from "react";
import { useQuery } from "@apollo/client";
import { Link as RouterLink } from "react-router-dom";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Typography,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Alert,
  Button,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { GET_USER_LISTS } from "@/features/lists/graphql/lists";
import { useAuth } from "@/context/AuthContext";
import { optimizeImageUrl } from "@/utils/cloudinary";
import { newRecipeForSlotHref } from "@/features/loadouts/utils/slotInput";
import { GET_MY_FILMSIM_DRAFTS } from "@/features/loadouts/graphql/loadouts";

interface ListFilmSim {
  id: string;
  name: string;
  slug: string;
  sampleImages?: { url: string }[];
}

interface FillSlotDialogProps {
  open: boolean;
  /** The loadout being filled; offers "New recipe" for this bank. */
  loadoutId?: string | null;
  slotIndex: number | null;
  onClose: () => void;
  onPick: (filmSim: { id: string; name: string }) => void;
}

const FilmSimRow: React.FC<{
  filmSim: ListFilmSim;
  onPick: FillSlotDialogProps["onPick"];
}> = ({ filmSim, onPick }) => (
  <Box
    onClick={() => onPick({ id: filmSim.id, name: filmSim.name })}
    role="button"
    tabIndex={0}
    aria-label={`Fill slot with ${filmSim.name}`}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick({ id: filmSim.id, name: filmSim.name });
      }
    }}
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1.5,
      p: 1,
      borderRadius: 1.5,
      cursor: "pointer",
      "&:hover": { backgroundColor: "action.hover" },
    }}
  >
    <Box
      sx={{
        width: 36,
        height: 36,
        borderRadius: 1,
        overflow: "hidden",
        backgroundColor: "surface.input",
        flexShrink: 0,
      }}
    >
      {filmSim.sampleImages?.[0]?.url && (
        <img
          src={optimizeImageUrl(filmSim.sampleImages[0].url, 72)}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </Box>
    <Typography variant="body2">{filmSim.name}</Typography>
  </Box>
);

// The one fill entry point: pick a film sim from your drafts or your lists
// (lists are the library the wallet packs from), or start a new recipe for
// the bank.
const FillSlotDialog: React.FC<FillSlotDialogProps> = ({
  open,
  loadoutId,
  slotIndex,
  onClose,
  onPick,
}) => {
  const { user } = useAuth();
  const { data, loading, error } = useQuery(GET_USER_LISTS, {
    variables: { userId: user?.id ?? "" },
    skip: !open || !user,
  });

  const { data: mine } = useQuery(GET_MY_FILMSIM_DRAFTS, {
    variables: { userId: user?.id ?? "" },
    skip: !open || !user,
  });

  const lists = (data?.getUserLists ?? []).filter(
    (list: { filmSims?: ListFilmSim[] }) => (list.filmSims?.length ?? 0) > 0
  );
  const drafts: ListFilmSim[] = (mine?.getUser?.filmSims ?? []).filter(
    (filmSim: { isPublic?: boolean | null }) => filmSim.isPublic === false
  );

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        Fill{" "}
        <Typography
          component="span"
          sx={{
            fontFamily: "monospace",
            fontWeight: 700,
            color: "secondary.main",
          }}
        >
          C{(slotIndex ?? 0) + 1}
        </Typography>{" "}
        from your lists
      </DialogTitle>
      <DialogContent dividers sx={{ minHeight: 240 }}>
        {loading && (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={28} />
          </Box>
        )}
        {error && <Alert severity="error">Couldn't load your lists.</Alert>}
        {loadoutId && slotIndex !== null && (
          <Button
            component={RouterLink}
            to={newRecipeForSlotHref(loadoutId, slotIndex)}
            startIcon={<AddIcon />}
            variant="outlined"
            fullWidth
            sx={{ mb: 2, justifyContent: "flex-start" }}
          >
            New recipe for C{slotIndex + 1}
          </Button>
        )}
        {drafts.length > 0 && (
          <Accordion disableGutters defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle2">Your drafts</Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ ml: 1 }}
              >
                {drafts.length} {drafts.length === 1 ? "draft" : "drafts"}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}
            >
              {drafts.map((filmSim) => (
                <FilmSimRow
                  key={filmSim.id}
                  filmSim={filmSim}
                  onPick={onPick}
                />
              ))}
            </AccordionDetails>
          </Accordion>
        )}
        {!loading && !error && lists.length === 0 && drafts.length === 0 && (
          <Alert severity="info">
            None of your lists contain film sims yet. Add recipes to a list
            first — lists are the library the wallet packs from.
          </Alert>
        )}
        {lists.map(
          (list: { id: string; name: string; filmSims: ListFilmSim[] }) => (
            <Accordion key={list.id} disableGutters>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2">{list.name}</Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ ml: 1 }}
                >
                  {list.filmSims.length} film sims
                </Typography>
              </AccordionSummary>
              <AccordionDetails
                sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}
              >
                {list.filmSims.map((filmSim) => (
                  <FilmSimRow
                    key={filmSim.id}
                    filmSim={filmSim}
                    onPick={onPick}
                  />
                ))}
              </AccordionDetails>
            </Accordion>
          )
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FillSlotDialog;
