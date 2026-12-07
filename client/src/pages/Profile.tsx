import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Your profile is your public page, with editing in place: /profile opens
 * it in edit mode, so old links and bookmarks still land somewhere useful.
 */
const Profile: React.FC = () => {
  const { user } = useAuth();
  if (!user?.id) return <Navigate to="/login" replace />;
  return <Navigate to={`/profile/${user.id}?edit=1`} replace />;
};

export default Profile;
