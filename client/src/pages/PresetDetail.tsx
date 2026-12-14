import React, { useState } from "react";
import {
  Box,
  Container,
  CircularProgress,
  Alert,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@apollo/client";
import {
  ADD_PHOTO_TO_PRESET,
  DOWNLOAD_PRESET,
  GET_PRESET_BY_SLUG,
  type GetPresetQueryData,
  type GetPresetQueryVariables,
} from "@/features/presets/graphql/presets";
import { useAuth } from "../context/AuthContext";
import { useFeatured } from "../hooks/useFeatured";
import {
  downloadXMP,
  type PresetData,
} from "@/features/presets/utils/xmp-compiler";
import { convertPresetSettingsToParsedSettings } from "@/features/presets/utils/presetDetailUtils";
import { normalizeToneCurve } from "@/features/settings/utils/xmp-parser";
import AddToListButton from "@/features/lists/components/AddToListButton";
import XmpSettingsDisplay from "@/features/settings/components/XmpSettingsDisplay";
import DiscussionThread from "@/features/discussions/components/DiscussionThread";
import DetailOpener from "../components/content/DetailOpener";
import DetailActionBar from "../components/content/DetailActionBar";
import MoreLikeThis from "../components/content/MoreLikeThis";
import { sectionTitleSx } from "../components/content/SampleImages";
import BeforeAfterSlider from "../components/media/BeforeAfterSlider";
import {
  getResponsiveImageSrcSet,
  optimizeImageUrl,
} from "../utils/cloudinary";
import ContentActionsMenu from "../components/content/ContentActionsMenu";
import ReportDialog from "@/features/moderation/components/ReportDialog";
import DeleteContentDialog from "../components/content/DeleteContentDialog";
import PresetDescription from "@/features/presets/components/PresetDescription";
import PresetSampleImages from "@/features/presets/components/PresetSampleImages";
import PresetActions from "@/features/presets/components/PresetActions";
import PresetCreatorNotes from "@/features/presets/components/PresetCreatorNotes";
import EditPresetDialog from "@/features/presets/components/dialogs/EditPresetDialog";
import DraftBanner from "../components/content/DraftBanner";
import AddPhotoDialog from "@/features/presets/components/dialogs/AddPhotoDialog";
import FullscreenImageDialog from "@/features/presets/components/dialogs/FullscreenImageDialog";
import { usePresetOperations } from "@/features/presets/hooks/usePresetOperations";
import { useContentPhotos } from "../hooks/useContentPhotos";
import { usePresetPhotoControls } from "../hooks/usePhotoControls";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { socialImageUrl } from "../utils/socialImage";
import { getErrorMessage } from "../utils/errorHandling";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import { useProfileBanner } from "@/features/profile/hooks/useProfileBanner";

const OPENER_WIDTHS = [800, 1200, 1600, 2000, 2560];

// The page leads with the look itself (words, photos, the creator's notes);
// the slider-by-slider settings sit one tap away. The tab lives in the URL so
// "?tab=details" can be linked and survives a reload.
type PresetTab = "overview" | "details";

const tabSx = {
  textTransform: "none",
  fontWeight: 700,
  fontSize: "1rem",
  letterSpacing: "-0.01em",
  minWidth: 0,
  px: 0,
  mr: 3,
} as const;

const PresetDetails: React.FC = () => {
  const { slug } = useParams();
  const { user: currentUser } = useAuth();
  const { isAdmin } = useFeatured();
  const [searchParams, setSearchParams] = useSearchParams();
  // A draft's private preview link carries ?preview=<token>.
  const preview = searchParams.get("preview");
  const { loading, error, data, refetch } = useQuery<
    GetPresetQueryData,
    GetPresetQueryVariables
  >(GET_PRESET_BY_SLUG, {
    variables: { slug: slug ?? "", preview },
    skip: !slug,
  });

  const preset = data?.getPreset;
  const requestedTab: PresetTab =
    searchParams.get("tab") === "details" ? "details" : "overview";

  const selectTab = (next: PresetTab) => {
    const params = new URLSearchParams(searchParams);
    if (next === "overview") params.delete("tab");
    else params.set("tab", next);
    setSearchParams(params, { replace: true });
  };
  const photoControls = usePresetPhotoControls(preset?.id, refetch);
  const { banner, setBanner } = useProfileBanner();

  // Download counting. The mutation has existed on the server since the
  // beginning and had never been called from anywhere, so downloads sat at
  // zero for every preset — which is also why MOST_DOWNLOADED needs it.
  const [recordDownload] = useMutation<
    { downloadPreset: boolean | null },
    { presetId: string }
  >(DOWNLOAD_PRESET);

  useDocumentMeta({
    title: preset?.title,
    description: preset?.description,
    image: socialImageUrl(preset ? getPresetCoverUrl(preset) : undefined),
  });

  const {
    deleteDialogOpen,
    setDeleteDialogOpen,
    editDialogOpen,
    setEditDialogOpen,
    parsedSettings,
    editFormData,
    setEditFormData,
    saveError,
    saveSuccess,
    deletingPreset,
    updatingPreset,
    handleEdit,
    handleDelete,
    handleDeletePreset,
    handleToggleFeatured,
    handleSettingsParsed,
    handleSavePreset,
  } = usePresetOperations(preset || { id: "", slug: "", title: "", tags: [] });

  const {
    addPhotoDialogOpen,
    setAddPhotoDialogOpen,
    photoFile,
    photoCaption,
    setPhotoCaption,
    uploadingPhoto,
    photoError,
    fullscreenImage,
    setFullscreenImage,
    currentImageId,
    currentImageFeatured,
    handlePhotoFileChange,
    handlePhotoUpload,
    handleImageClick,
    handleToggleFeaturedPhoto,
  } = useContentPhotos({
    contentId: preset?.id || "",
    addPhotoMutation: ADD_PHOTO_TO_PRESET,
    reloadOnFeaturedToggle: true,
  });

  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const menuOpen = Boolean(menuAnchorEl);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  const handleReport = () => {
    handleMenuClose();
    setReportDialogOpen(true);
  };

  const handleDownloadXMP = () => {
    if (!preset) return;

    const presetData: PresetData = {
      title: preset.title,
      description: preset.description || "",
      settings: preset.settings || {},
      toneCurve: {
        rgb: normalizeToneCurve(preset.toneCurve?.rgb, "points"),
        red: normalizeToneCurve(preset.toneCurve?.red, "points"),
        green: normalizeToneCurve(preset.toneCurve?.green, "points"),
        blue: normalizeToneCurve(preset.toneCurve?.blue, "points"),
      },
      whiteBalance: "Custom",
      cameraProfile: "Adobe Standard",
      profileName: "Adobe Standard",
      version: "15.0",
      processVersion: "15.0",
      creator: preset.creator?.username || "VISOR",
      dateCreated: preset.createdAt,
    };

    downloadXMP(presetData);

    // Fire and forget, and deliberately after the file is on its way: the XMP
    // is compiled in the browser, so a failed or unauthenticated count must
    // never stop someone getting their preset.
    recordDownload({ variables: { presetId: preset.id } }).catch(() => {});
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
          Error loading preset: {getErrorMessage(error)}
        </Alert>
      </Container>
    );
  }

  if (!preset) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="info">Preset not found</Alert>
      </Container>
    );
  }

  const isOwner =
    currentUser && preset.creator && currentUser.id === preset.creator.id;
  const beforeImage = preset.beforeImage?.url;
  const afterImage = preset.afterImage?.url;
  const bannerUrl = getPresetCoverUrl(preset);
  // No settings means nothing to tab into, so the page is just the overview.
  const hasDetails = !!preset.settings;
  const tab: PresetTab = hasDetails ? requestedTab : "overview";

  return (
    <>
      <DetailOpener
        kicker="Preset"
        title={preset.title}
        creator={preset.creator}
        media={
          <BeforeAfterSlider
            beforeImage={optimizeImageUrl(beforeImage, 2000)}
            afterImage={optimizeImageUrl(afterImage, 2000)}
            beforeImageSrcSet={getResponsiveImageSrcSet(beforeImage, OPENER_WIDTHS)}
            afterImageSrcSet={getResponsiveImageSrcSet(afterImage, OPENER_WIDTHS)}
            sizes="100vw"
            loading="eager"
            height="100%"
            rounded={false}
            label={preset.title}
          />
        }
      />

      <Container maxWidth="md" sx={{ mb: 12 }}>
        {preset.isPublic === false && (isOwner || isAdmin) && (
          <DraftBanner
            kind="preset"
            id={preset.id}
            slug={preset.slug}
            previewToken={preset.previewToken}
            onChanged={() => refetch()}
            checks={[
              { label: "A photo", done: Boolean(afterImage) },
              { label: "Tags", done: (preset.tags?.length ?? 0) > 0 },
              { label: "A description", done: Boolean(preset.description?.trim()) },
            ]}
          />
        )}
        {preset.isPublic === false && !isOwner && !isAdmin && (
          <Alert severity="info" sx={{ mb: 3 }}>
            You're looking at a preview. This preset isn't published yet.
          </Alert>
        )}
        <DetailActionBar
          featured={!!preset.featured}
          isAdmin={isAdmin}
          showMenu={!!currentUser}
          onFeaturedToggle={handleToggleFeatured}
          onMenuOpen={handleMenuOpen}
        >
          {/* The main thing people come for, so it leads the row. */}
          <PresetActions
            isAuthenticated={!!currentUser}
            onDownload={handleDownloadXMP}
          />
          <AddToListButton presetId={preset.id} itemName={preset.title} />
        </DetailActionBar>

        {/* Signed in only: reporting anonymously would be unattributable. */}
        {currentUser && (
          <ContentActionsMenu
            anchorEl={menuAnchorEl}
            open={menuOpen}
            onClose={handleMenuClose}
            isOwner={!!isOwner}
            canManage={!!isOwner || isAdmin}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onReport={handleReport}
            onToggleBanner={
              bannerUrl
                ? () => setBanner(banner === bannerUrl ? null : bannerUrl)
                : undefined
            }
            isBanner={!!bannerUrl && banner === bannerUrl}
          />
        )}

        {hasDetails && (
          <Tabs
            value={tab}
            onChange={(_, next: PresetTab) => selectTab(next)}
            aria-label="Preset sections"
            sx={{
              mt: { xs: 3, md: 4 },
              borderBottom: 1,
              borderColor: "divider",
              minHeight: 0,
            }}
          >
            <Tab
              value="overview"
              label="Overview"
              id="preset-tab-overview"
              aria-controls="preset-panel-overview"
              disableRipple
              sx={tabSx}
            />
            <Tab
              value="details"
              label="Details"
              id="preset-tab-details"
              aria-controls="preset-panel-details"
              disableRipple
              sx={tabSx}
            />
          </Tabs>
        )}

        {tab === "overview" ? (
          <Box
            role={hasDetails ? "tabpanel" : undefined}
            id="preset-panel-overview"
            aria-labelledby={hasDetails ? "preset-tab-overview" : undefined}
            sx={hasDetails ? { pt: { xs: 1.5, md: 2 } } : undefined}
          >
            <PresetDescription
              description={preset.description}
              tags={preset.tags}
            />

            <PresetSampleImages
              afterImage={afterImage}
              presetTitle={preset.title}
              sampleImages={preset.sampleImages}
              onImageClick={handleImageClick}
              onAddPhotoClick={() => setAddPhotoDialogOpen(true)}
              showAddButton={!!currentUser}
              thumbnail={preset.thumbnail}
              canManagePhotos={!!isOwner || isAdmin}
              onSetCoverPhoto={photoControls.setCoverPhoto}
              onResetCoverPhoto={photoControls.resetCoverPhoto}
              onDeletePhoto={photoControls.deletePhoto}
            />

            {preset.notes && (
              <PresetCreatorNotes notes={preset.notes} creator={preset.creator} />
            )}

            <Box mt={6}>
              <DiscussionThread
                itemId={preset.id}
                itemType="preset"
                itemTitle={preset.title}
                isEmbedded={true}
                showPreviewOnly={false}
                minimalHeader={true}
              />
            </Box>
          </Box>
        ) : (
          <Box
            component="section"
            role="tabpanel"
            id="preset-panel-details"
            aria-labelledby="preset-tab-details"
            sx={{ mt: { xs: 4, md: 5 } }}
          >
            <Typography component="h2" sx={{ ...sectionTitleSx, mb: 2.5 }}>
              The recipe
            </Typography>
            <XmpSettingsDisplay
              layout="recipe"
              settings={convertPresetSettingsToParsedSettings(
                preset.settings,
                preset
              )}
            />
          </Box>
        )}

        <MoreLikeThis excludeId={preset.id} tagId={preset.tags?.[0]?.id} />

      <EditPresetDialog
        open={editDialogOpen}
        formData={editFormData}
        parsedSettings={parsedSettings}
        saveError={saveError}
        saveSuccess={saveSuccess}
        updating={updatingPreset}
        currentSettings={preset.settings}
        presetEffects={preset.effects || {}}
        onClose={() => setEditDialogOpen(false)}
        onFormDataChange={setEditFormData}
        onSettingsParsed={handleSettingsParsed}
        onSave={handleSavePreset}
      />

      <DeleteContentDialog
        open={deleteDialogOpen}
        title="Delete Preset"
        description={`Are you sure you want to delete "${preset.title}"? This action cannot be undone and will permanently remove the preset and all associated images from the database.`}
        deleting={deletingPreset}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeletePreset}
      />

      <AddPhotoDialog
        open={addPhotoDialogOpen}
        presetTitle={preset.title}
        photoFile={photoFile}
        photoCaption={photoCaption}
        uploading={uploadingPhoto}
        error={photoError}
        onClose={() => setAddPhotoDialogOpen(false)}
        onFileChange={handlePhotoFileChange}
        onCaptionChange={setPhotoCaption}
        onUpload={handlePhotoUpload}
      />

      <ReportDialog
        open={reportDialogOpen}
        onClose={() => setReportDialogOpen(false)}
        targetType="PRESET"
        targetId={preset.id}
        targetName={preset.title}
      />

      <FullscreenImageDialog
        open={!!fullscreenImage}
        imageUrl={fullscreenImage}
        isFeatured={currentImageFeatured}
        showFeaturedToggle={isAdmin && !!currentImageId}
        onClose={() => setFullscreenImage(null)}
        onFeaturedToggle={handleToggleFeaturedPhoto}
      />
      </Container>
    </>
  );
};

export default PresetDetails;
