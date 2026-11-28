/// <reference types="vite-plugin-pwa/react" />
import React from "react";
import { Alert, Button, Snackbar } from "@mui/material";
import { useRegisterSW } from "virtual:pwa-register/react";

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
              onClick={() => updateServiceWorker(true)}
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
