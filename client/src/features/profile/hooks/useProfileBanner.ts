import { useMutation, useQuery } from "@apollo/client";
import { useAuth } from "@/context/AuthContext";
import {
  GET_USER_PROFILE,
  UPDATE_USER_PROFILE,
} from "@/features/auth/graphql/users";

/**
 * Your chosen profile banner, and a way to set or clear it from one of your
 * own presets or film sims.
 */
export const useProfileBanner = () => {
  const { user } = useAuth();
  const { data } = useQuery(GET_USER_PROFILE, { skip: !user });
  const [updateProfile] = useMutation(UPDATE_USER_PROFILE, {
    refetchQueries: ["GetUserProfile", "GetUserUploads"],
  });

  const banner: string | null = data?.getCurrentUser?.bannerImage ?? null;
  const setBanner = (url: string | null) =>
    updateProfile({
      variables: { input: JSON.stringify({ bannerImage: url }) },
    });

  return { banner, setBanner };
};
