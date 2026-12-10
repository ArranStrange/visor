import { clearStoredCamera } from "@/context/camera-storage";
import { clearOfflineLoadouts } from "@/features/loadouts/utils/offlineLoadouts";
import { clearLoadoutImages } from "@/features/loadouts/utils/offlineImages";

/**
 * Everything on this device that belongs to the signed-in account.
 *
 * This exists because the keys were being cleared in one place and forgotten in
 * another: AuthContext.logout cleared all of them, while the force-logout path
 * in apolloClient removed only the token and the user, leaving the primary
 * camera and the offline wallet snapshot behind for whoever signed in next.
 *
 * Every path that ends or begins a session goes through clearSession(), so
 * adding another piece of account-scoped state is a one-line change here rather
 * than a hunt through every caller.
 */

export const TOKEN_KEY = "visor_token";
export const USER_KEY = "user";

/**
 * Deliberately NOT cleared here: `visor_dial_in_completed` and
 * `visor_install_dismissed`. Those record what this browser has already been
 * asked, not who is signed in — clearing them would re-prompt the same person
 * to install the app every time they signed out and back in.
 */
export const clearSession = (): void => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Private mode and blocked site data both throw. Nothing to recover.
  }
  // The primary camera is personal to the account, not the browser.
  clearStoredCamera();
  // Apollo's in-memory cache is wiped on sign-out; this copy is on disk and
  // outlives it, so it has to be removed explicitly or the next account sees
  // the previous one's wallet when their own request fails.
  clearOfflineLoadouts();
  // And the photos that went with it.
  void clearLoadoutImages();
};
