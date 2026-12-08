/// <reference types="vite-plugin-pwa/react" />
import React from "react";
import { Alert, Button, Snackbar } from "@mui/material";
import { useRegisterSW } from "virtual:pwa-register/react";

const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers the service worker and offers — never forces — an update.
 *
 * The plugin is configured with registerType "prompt" for one reason: a
 * user mid-dial-in is stood at their camera copying numbers off this
 * screen. `autoUpdate` would reload the page under them and restart the
 * sequence. So the new worker waits, and this is the only thing that
 * lets it through.
 */
const ServiceWorkerUpdatePrompt: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    // The browser only looks for a new worker on navigation, and this is a
    // single-page app: a tab left open never navigates, so it never hears
    // about a release. Ask again hourly and whenever the tab comes back.
    onRegisteredSW: (_swUrl, registration) => {
      if (!registration) return;
      const check = () => {
        if (registration.installing || !navigator.onLine) return;
        registration.update().catch(() => undefined);
      };
      setInterval(check, UPDATE_CHECK_MS);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    },
    onRegisterError: (error) =>
      console.error("Service worker registration failed:", error),
  });

  return (
    <Snackbar
      open={needRefresh}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ mb: { xs: 8, md: 2 } }}
    >
      <Alert
        severity="info"
        variant="outlined"
        sx={{ backgroundColor: "surface.raised" }}
        action={
          <>
            <Button
              size="small"
              color="inherit"
              onClick={() => {
                // A page opened before any worker was installed isn't
                // controlled by one, so the hand-over that triggers the
                // reload never comes. The new worker is already in charge
                // of the next load; just reload.
                if (!navigator.serviceWorker?.controller) {
                  window.location.reload();
                  return;
                }
                updateServiceWorker(true);
              }}
            >
              Reload
            </Button>
            <Button
              size="small"
              color="inherit"
              onClick={() => setNeedRefresh(false)}
            >
              Later
            </Button>
          </>
        }
      >
        A new version is ready.
      </Alert>
    </Snackbar>
  );
};

export default ServiceWorkerUpdatePrompt;
