import { useEffect } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/context/AuthContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  GET_MY_LOADOUTS,
  type GetMyLoadoutsData,
} from "@/features/loadouts/graphql/loadouts";
import { saveOfflineLoadouts } from "@/features/loadouts/utils/offlineLoadouts";
import { cacheLoadoutImages } from "@/features/loadouts/utils/offlineImages";

/**
 * Keeps the phone's copy of your loadouts (and their photos) current from
 * the moment the app opens, not only after a visit to the wallet — so the
 * day you're out of signal, what you saved yesterday is there. Renders
 * nothing.
 */
const OfflineLoadoutsSync = () => {
  const { isAuthenticated, user } = useAuth();
  const online = useOnlineStatus();
  const { data } = useQuery<GetMyLoadoutsData>(GET_MY_LOADOUTS, {
    skip: !isAuthenticated || !online,
    // Shares the wallet's cache entry, so opening the wallet afterwards is
    // instant rather than a second request.
    fetchPolicy: "cache-and-network",
  });

  const loadouts = data?.getMyLoadouts;
  useEffect(() => {
    if (!loadouts || !user?.id) return;
    saveOfflineLoadouts(loadouts, user.id);
    void cacheLoadoutImages(loadouts);
  }, [loadouts, user?.id]);

  return null;
};

export default OfflineLoadoutsSync;
