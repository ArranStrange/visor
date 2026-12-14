import React, { useState } from "react";
import { Container, Box, CircularProgress, Alert } from "@mui/material";
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
  GET_FILMSIM_BY_SLUG,
  type GetFilmSimQueryData,
  type GetFilmSimQueryVariables,
} from "@/features/film-sims/graphql/filmSims";
import { useAuth } from "../context/AuthContext";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { socialImageUrl } from "../utils/socialImage";
import { useFeatured } from "../hooks/useFeatured";
import AddToListButton from "@/features/lists/components/AddToListButton";
import DiscussionThread from "@/features/discussions/components/DiscussionThread";
import FilmSimCameraSettings from "@/features/film-sims/components/FilmSimCameraSettings";
import CompatibilityChip from "@/features/compatibility/components/CompatibilityChip";
import EditFilmSimDialog from "@/features/film-sims/components/EditFilmSimDialog";
import DraftBanner from "../components/content/DraftBanner";
import RecommendedPresetsManager from "@/features/film-sims/components/RecommendedPresetsManager";
import { useProfileBanner } from "@/features/profile/hooks/useProfileBanner";
import DetailOpener from "../components/content/DetailOpener";
import DetailActionBar from "../components/content/DetailActionBar";
import MoreLikeThis from "../components/content/MoreLikeThis";
import SampleSlideshow from "../components/media/SampleSlideshow";
import ContentActionsMenu from "../components/content/ContentActionsMenu";
import ReportDialog from "@/features/moderation/components/ReportDialog";
import DeleteContentDialog from "../components/content/DeleteContentDialog";
import FilmSimDescription from "@/features/film-sims/components/FilmSimDescription";
import FilmSimSampleImages from "@/features/film-sims/components/FilmSimSampleImages";
import FilmSimCreatorNotes from "@/features/film-sims/components/FilmSimCreatorNotes";
import FilmSimRecommendedPresets from "@/features/film-sims/components/FilmSimRecommendedPresets";
import FullscreenImageDialog from "@/features/presets/components/dialogs/FullscreenImageDialog";
import { useFilmSimOperations } from "@/features/film-sims/hooks/useFilmSimOperations";
import { useContentPhotos } from "../hooks/useContentPhotos";
import { useFilmSimPhotoControls } from "../hooks/usePhotoControls";
import { getErrorMessage } from "../utils/errorHandling";

const FilmSimDetails: React.FC = () => {
  const { slug } = useParams();
  // A draft's private preview link carries ?preview=<token>.
  const [searchParams] = useSearchParams();
  const preview = searchParams.get("preview");
  const { user: currentUser } = useAuth();
  const { isAdmin } = useFeatured();
  const { loading, error, data, refetch } = useQuery<
    GetFilmSimQueryData,
    GetFilmSimQueryVariables
  >(GET_FILMSIM_BY_SLUG, {
    variables: { slug: slug ?? "", preview },
    skip: !slug,
  });

  const filmSim = data?.getFilmSim;

  useDocumentMeta({
    title: filmSim?.name,
    description: filmSim?.description,
    image: socialImageUrl(filmSim?.sampleImages?.[0]?.url),
  });

  const {
    deleteDialogOpen,
    setDeleteDialogOpen,
    editDialogOpen,
    setEditDialogOpen,
    deletingFilmSim,
    handleEdit,
    handleDelete,
    handleDeleteFilmSim,
    handleToggleFeatured,
  } = useFilmSimOperations(filmSim || { id: "", name: "" }, refetch);

  const photoControls = useFilmSimPhotoControls(filmSim?.id, refetch);
  const { banner, setBanner } = useProfileBanner();

  const {
    fullscreenImage,
    setFullscreenImage,
    currentImageId,
    currentImageFeatured,
    handleImageClick,
    handleToggleFeaturedPhoto,
  } = useContentPhotos({ contentId: filmSim?.id || "" });

  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const [recommendedPresetsDialogOpen, setRecommendedPresetsDialogOpen] =
    useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  const menuOpen = Boolean(menuAnchorEl);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  const handleEditClick = () => {
    handleMenuClose();
    handleEdit();
  };

  const handleDeleteClick = () => {
    handleMenuClose();
    handleDelete();
  };

  const handleReportClick = () => {
    handleMenuClose();
    setReportDialogOpen(true);
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">
          Error loading film simulation: {getErrorMessage(error)}
        </Alert>
      </Container>
    );
  }

  if (!filmSim) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="info">Film simulation not found</Alert>
      </Container>
    );
  }

  const bannerUrl = filmSim.sampleImages?.[0]?.url;
  const isOwner =
    currentUser && filmSim.creator && currentUser.id === filmSim.creator.id;
  // Admins can edit anyone's film sim, as the server allows.
  const canManage = !!isOwner || isAdmin;

  return (
    <>
      <DetailOpener
        mirror
        kicker="Film sim recipe"
        title={filmSim.name}
        creator={filmSim.creator}
        media={
          <SampleSlideshow
            dotsLeft
            label={filmSim.name}
            urls={(filmSim.sampleImages ?? [])
              .map((image) => image?.url)
              .filter((url): url is string => Boolean(url))}
          />
        }
      />

      <Container maxWidth="md" sx={{ mb: 12 }}>
        {filmSim.isPublic === false && canManage && (
          <DraftBanner
            kind="filmsim"
            id={filmSim.id}
            slug={filmSim.slug}
            previewToken={filmSim.previewToken}
            onChanged={() => refetch()}
            checks={[
              { label: "A photo", done: (filmSim.sampleImages?.length ?? 0) > 0 },
              { label: "Tags", done: (filmSim.tags?.length ?? 0) > 0 },
              { label: "A description", done: Boolean(filmSim.description?.trim()) },
            ]}
          />
        )}
        {filmSim.isPublic === false && !canManage && (
          <Alert severity="info" sx={{ mb: 3 }}>
            You're looking at a preview. This recipe isn't published yet.
          </Alert>
        )}
        <DetailActionBar
          featured={!!filmSim.featured}
          isAdmin={isAdmin}
          showMenu={!!currentUser}
          onFeaturedToggle={handleToggleFeatured}
          onMenuOpen={handleMenuOpen}
          menuButtonTestId="film-sim-menu-button"
        >
          <AddToListButton filmSimId={filmSim.id} itemName={filmSim.name} />
          <CompatibilityChip
            size="medium"
            showUnverified
            settings={filmSim.settings}
            compatibleSensors={filmSim.compatibleSensors}
          />
        </DetailActionBar>

        {/* Signed in only: reporting anonymously would be unattributable. */}
        {currentUser && (
          <ContentActionsMenu
            anchorEl={menuAnchorEl}
            open={menuOpen}
            onClose={handleMenuClose}
            isOwner={!!isOwner}
            canManage={canManage}
            onEdit={handleEditClick}
            onDelete={handleDeleteClick}
            onReport={handleReportClick}
            deleteTestId="film-sim-delete-menu-item"
            onToggleBanner={
              bannerUrl
                ? () => setBanner(banner === bannerUrl ? null : bannerUrl)
                : undefined
            }
            isBanner={!!bannerUrl && banner === bannerUrl}
          />
        )}

        <FilmSimDescription
          description={filmSim.description}
          tags={filmSim.tags}
          compatibleSensors={filmSim.compatibleSensors}
        />

        <FilmSimCameraSettings settings={filmSim.settings} />

        <FilmSimSampleImages
          filmSimName={filmSim.name}
          sampleImages={filmSim.sampleImages}
          onImageClick={handleImageClick}
          canManagePhotos={canManage}
          onSetMainPhoto={photoControls.setMainPhoto}
          onDeletePhoto={photoControls.deletePhoto}
        />

        <FilmSimCreatorNotes notes={filmSim.notes} creator={filmSim.creator} />

        <FilmSimRecommendedPresets
          presets={filmSim.recommendedPresets}
          isOwner={canManage}
          onManageClick={() => setRecommendedPresetsDialogOpen(true)}
        />

        <Box mt={6}>
          <DiscussionThread
            itemId={filmSim.id}
            itemType="filmsim"
            itemTitle={filmSim.name}
            isEmbedded={true}
            showPreviewOnly={false}
            minimalHeader={true}
          />
        </Box>

        <MoreLikeThis excludeId={filmSim.id} tagId={filmSim.tags?.[0]?.id} />

      <EditFilmSimDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        filmSim={filmSim}
        onSuccess={refetch}
      />

      <DeleteContentDialog
        open={deleteDialogOpen}
        title="Delete Film Simulation"
        description={`Are you sure you want to delete "${filmSim.name}"? This action cannot be undone and will permanently remove the film simulation and all associated images from the database.`}
        deleting={deletingFilmSim}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteFilmSim}
        dialogTestId="film-sim-delete-dialog"
        confirmTestId="film-sim-delete-confirm-button"
      />

      <FullscreenImageDialog
        open={!!fullscreenImage}
        imageUrl={fullscreenImage}
        isFeatured={currentImageFeatured}
        showFeaturedToggle={isAdmin && !!currentImageId}
        onClose={() => setFullscreenImage(null)}
        onFeaturedToggle={handleToggleFeaturedPhoto}
      />

      <ReportDialog
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
        targetType="FILMSIM"
        targetId={filmSim.id}
        targetName={filmSim.name}
      />

      <RecommendedPresetsManager
        open={recommendedPresetsDialogOpen}
        onClose={() => setRecommendedPresetsDialogOpen(false)}
        filmSimId={filmSim.id}
        filmSimName={filmSim.name}
        currentRecommendedPresets={filmSim.recommendedPresets || []}
      />
      </Container>
    </>
  );
};

export default FilmSimDetails;
