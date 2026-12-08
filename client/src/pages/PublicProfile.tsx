import React, { useState } from "react";
import {
  Avatar,
  Container,
  Box,
  Button,
  CircularProgress,
  Alert as MuiAlert,
  Snackbar,
} from "@mui/material";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
  GET_USER_UPLOADS,
  type GetUserUploadsQueryData,
  type GetUserUploadsQueryVariables,
} from "@/features/auth/graphql/users";
import {
  GET_USER_LISTS_FOR_PUBLIC_PROFILE as GET_USER_LISTS,
  type GetPublicProfileListsQueryData,
  type GetPublicProfileListsQueryVariables,
} from "@/features/lists/graphql/lists";
import { useAuth } from "../context/AuthContext";
import ProfileEditor from "@/features/profile/components/ProfileEditor";
import { getPresetCoverUrl } from "@/features/presets/utils/presetCover";
import { getResponsiveImageSrcSet, optimizeImageUrl } from "@/utils/cloudinary";
import PublicProfileInfo from "@/features/profile/components/PublicProfileInfo";
import ProfileListsSection from "@/features/profile/components/ProfileListsSection";
import ProfileUploadsGrid from "@/features/profile/components/ProfileUploadsGrid";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { socialImageUrl } from "../utils/socialImage";
import { getErrorMessage } from "../utils/errorHandling";

const PublicProfile: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const editing = searchParams.get("edit") === "1";
  const setEditing = (on: boolean) =>
    setSearchParams(on ? { edit: "1" } : {}, { replace: true });

  const {
    loading: userLoading,
    error: userError,
    data: userData,
  } = useQuery<GetUserUploadsQueryData, GetUserUploadsQueryVariables>(
    GET_USER_UPLOADS,
    {
      variables: { userId: userId! },
      skip: !userId,
    }
  );

  const {
    loading: listsLoading,
    error: listsError,
    data: listsData,
  } = useQuery<
    GetPublicProfileListsQueryData,
    GetPublicProfileListsQueryVariables
  >(GET_USER_LISTS, {
    variables: { userId: userId! },
    skip: !userId,
  });

  const isOwnProfile = currentUser?.id === userId;
  const loading = userLoading || listsLoading;
  const error = userError || listsError;

  // Before the early returns below: hooks cannot live after a conditional
  // return, so this reads the query data rather than the narrowed `user`.
  const profile = userData?.getUser;
  useDocumentMeta({
    title: profile?.username && `${profile.username}'s presets and film sims`,
    description:
      profile?.bio ||
      (profile?.username
        ? `Presets and film simulation recipes shared by ${profile.username}.`
        : undefined),
    image: socialImageUrl(profile?.avatar),
  });

  if (loading && !userData) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="80vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <MuiAlert severity="error">
          Error loading profile: {getErrorMessage(error)}
        </MuiAlert>
      </Container>
    );
  }

  const user = userData?.getUser;
  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <MuiAlert severity="error">User not found</MuiAlert>
      </Container>
    );
  }

  const presets = user.presets || [];
  const filmSims = user.filmSims || [];
  const lists = listsData?.getUserLists || [];
  const likeCount =
    presets.reduce((total, preset) => total + (preset.likes?.length || 0), 0) +
    filmSims.reduce(
      (total, filmSim) => total + (filmSim.likes?.length || 0),
      0
    );

  // The banner: the one they chose, else their most-liked photo, else the
  // newest.
  const coverImage = user.bannerImage || [
    ...presets.map((p) => ({
      url: getPresetCoverUrl(p),
      likes: p.likes?.length || 0,
      at: p.createdAt,
    })),
    ...filmSims.map((f) => ({
      url: f.sampleImages?.[0]?.url,
      likes: f.likes?.length || 0,
      at: f.createdAt,
    })),
  ]
    .filter((item): item is { url: string; likes: number; at: string } =>
      Boolean(item.url)
    )
    .sort(
      (x, y) =>
        y.likes - x.likes || String(y.at).localeCompare(String(x.at))
    )[0]?.url;

  const handleShare = async () => {
    const shareData = {
      title: `${user.username}'s Profile on VISOR`,
      text: `Check out ${user.username}'s presets and film sims on VISOR!`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (!(err instanceof Error) || err.name !== "AbortError") {
          console.error("Error sharing profile:", err);
        }
      }
    } else {
      // Fallback for desktop or unsupported browsers
      try {
        await navigator.clipboard.writeText(window.location.href);
        setSnackbarMessage("Profile URL copied to clipboard!");
        setSnackbarOpen(true);
      } catch {
        setSnackbarMessage("Failed to copy URL.");
        setSnackbarOpen(true);
      }
    }
  };

  const handleSnackbarClose = (
    _event?: React.SyntheticEvent | Event,
    reason?: string
  ) => {
    if (reason === "clickaway") {
      return;
    }
    setSnackbarOpen(false);
  };

  return (
    <>
      <ProfileCover image={coverImage} />
      <Container maxWidth="lg" sx={{ mb: 12 }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: { xs: 1.5, md: 2 },
            mt: coverImage ? { xs: -6, md: -9 } : { xs: 3, md: 5 },
            position: "relative",
          }}
        >
          <Avatar
            src={optimizeImageUrl(user.avatar, 320)}
            alt=""
            sx={{
              width: { xs: 96, md: 136 },
              height: { xs: 96, md: 136 },
              fontSize: { xs: 36, md: 48 },
              border: 4,
              borderColor: "background.default",
              bgcolor: "surface.raised",
              color: "text.primary",
            }}
          >
            {user.username.charAt(0).toUpperCase()}
          </Avatar>
          <PublicProfileInfo
            username={user.username}
            bio={user.bio}
            instagram={user.instagram}
            cameras={user.cameras}
            presetCount={presets.length}
            filmSimCount={filmSims.length}
            likeCount={likeCount}
            isOwnProfile={isOwnProfile}
            isEditing={editing}
            onEdit={() => setEditing(true)}
            onShare={handleShare}
          />
        </Box>

        {editing && <ProfileEditor onDone={() => setEditing(false)} />}

        <ProfileUploadsGrid
          presets={presets}
          filmSims={filmSims}
          emptyStateMessage={
            isOwnProfile
              ? "Nothing shared yet. Your presets and film sims will appear here."
              : `${user.username} hasn't shared anything yet.`
          }
          emptyAction={
            isOwnProfile ? (
              <Button
                variant="contained"
                onClick={() => navigate("/upload")}
                sx={{ borderRadius: 999, px: 2.5 }}
              >
                Share your first look
              </Button>
            ) : undefined
          }
        />

        <ProfileListsSection
          lists={lists}
          owner={{ id: user.id, username: user.username, avatar: user.avatar }}
        />
      </Container>
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <MuiAlert
          onClose={handleSnackbarClose}
          severity="success"
          sx={{ width: "100%" }}
        >
          {snackbarMessage}
        </MuiAlert>
      </Snackbar>
    </>
  );
};

export default PublicProfile;

/** A wide strip of the person's best photo, fading into the page. */
const ProfileCover: React.FC<{ image?: string }> = ({ image }) => {
  if (!image) return null;
  return (
    <Box
      aria-hidden
      sx={{
        position: "relative",
        height: { xs: 180, sm: 260, md: 340 },
        overflow: "hidden",
        bgcolor: "surface.sunken",
      }}
    >
      <Box
        component="img"
        src={optimizeImageUrl(image, 1600)}
        srcSet={getResponsiveImageSrcSet(image, [800, 1200, 1600, 2000])}
        sizes="100vw"
        alt=""
        sx={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          // Aim above the middle: in a portrait photo used as a banner the
          // subject is usually in the upper part, not the centre strip.
          objectPosition: "center 35%",
          display: "block",
        }}
      />
      <Box
        sx={(theme) => ({
          position: "absolute",
          inset: 0,
          background: `linear-gradient(to top, ${theme.palette.background.default} 0%, rgba(0,0,0,0) 60%)`,
        })}
      />
    </Box>
  );
};
