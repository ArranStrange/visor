import React, { useState } from "react";
import { Alert, Box, Link, Typography } from "@mui/material";
import { useMutation, useQuery } from "@apollo/client";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { uploadToCloudinary } from "@/utils/cloudinary";
import {
  GET_USER_PROFILE,
  UPDATE_USER_PROFILE,
} from "@/features/auth/graphql/users";
import ProfileHeader from "@/features/profile/components/ProfileHeader";
import ProfileEditForm from "@/features/profile/components/ProfileEditForm";
import { getErrorMessage } from "@/utils/errorHandling";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface ProfileEditorProps {
  /** Called after saving or cancelling. */
  onDone: () => void;
}

/**
 * Edit mode of your own profile, opened in place on the profile page: photo,
 * bio, Instagram and cameras. Email and password stay in account settings.
 */
const ProfileEditor: React.FC<ProfileEditorProps> = ({ onDone }) => {
  const { updateUser } = useAuth();
  const [formData, setFormData] = useState({
    bio: "",
    instagram: "",
    cameras: [] as string[],
  });
  const [newCamera, setNewCamera] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const { data } = useQuery(GET_USER_PROFILE, {
    onCompleted: (result) => {
      const user = result?.getCurrentUser;
      if (!user) return;
      setFormData({
        bio: user.bio || "",
        instagram: user.instagram || "",
        cameras: Array.isArray(user.cameras) ? user.cameras : [],
      });
    },
  });
  const user = data?.getCurrentUser;

  const [updateProfile] = useMutation(UPDATE_USER_PROFILE, {
    // The profile page reads the public query; refresh it after saving.
    refetchQueries: ["GetUserUploads", "GetUserProfile"],
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddCamera = () => {
    const camera = newCamera.trim();
    if (camera && !formData.cameras.includes(camera)) {
      setFormData((prev) => ({ ...prev, cameras: [...prev.cameras, camera] }));
      setNewCamera("");
    }
  };

  const handleRemoveCamera = (camera: string) => {
    setFormData((prev) => ({
      ...prev,
      cameras: prev.cameras.filter((c) => c !== camera),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await updateProfile({
        variables: { input: JSON.stringify(formData) },
      });
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAvatarChange = async (file: File) => {
    setAvatarError(null);
    if (!AVATAR_TYPES.includes(file.type) || file.size > MAX_AVATAR_BYTES) {
      setAvatarError(
        "Please select a valid image file (JPEG, PNG, WebP) under 5MB"
      );
      return;
    }
    try {
      setIsUploadingAvatar(true);
      const { url } = await uploadToCloudinary(file, {
        uploadPreset: "ProfilePhotos",
      });
      await updateProfile({
        variables: { input: JSON.stringify({ avatar: url }) },
      });
      updateUser({ avatar: url });
    } catch (uploadError) {
      console.error("Error uploading avatar:", uploadError);
      setAvatarError("Failed to upload profile picture");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <Box
      component="section"
      aria-label="Edit profile"
      sx={{
        my: { xs: 4, md: 5 },
        py: { xs: 3, md: 4 },
        borderTop: 1,
        borderBottom: 1,
        borderColor: "divider",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "180px minmax(0, 1fr)" },
        gap: { xs: 3, md: 5 },
      }}
    >
      <ProfileHeader
        avatarUrl={user?.avatar}
        avatarAlt={user?.username || ""}
        avatarSize={{ xs: 96, md: 132 }}
        onAvatarChange={handleAvatarChange}
        avatarUploading={isUploadingAvatar}
        avatarError={avatarError}
      >
        <Typography variant="caption" color="text.secondary">
          Change photo
        </Typography>
      </ProfileHeader>

      <Box>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <ProfileEditForm
          bio={formData.bio}
          instagram={formData.instagram}
          cameras={formData.cameras}
          newCamera={newCamera}
          isEditing
          onFieldChange={handleInputChange}
          onNewCameraChange={setNewCamera}
          onAddCamera={handleAddCamera}
          onRemoveCamera={handleRemoveCamera}
          onSubmit={handleSubmit}
          onStartEdit={() => undefined}
          onCancelEdit={onDone}
        />
        <Link
          component={RouterLink}
          to="/settings/account"
          sx={{ display: "inline-block", mt: 2, fontSize: "0.875rem" }}
        >
          Email, password and account deletion
        </Link>
      </Box>
    </Box>
  );
};

export default ProfileEditor;
