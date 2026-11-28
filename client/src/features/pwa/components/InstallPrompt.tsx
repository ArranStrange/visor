import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Snackbar, Typography } from "@mui/material";
import IosShareIcon from "@mui/icons-material/IosShare";
import {
  DIAL_IN_COMPLETED_EVENT,
  INSTALL_AVAILABLE_EVENT,
  type InstallOffer,
  chooseInstallOffer,
  clearDeferredPrompt,
  dismissInstall,
  getDeferredPrompt,
  hasCompletedDialIn,
  isInstallDismissed,
  isIosBrowser,
  isRunningStandalone,
} from "@/features/pwa/utils/installPrompt";

const currentOffer = (): InstallOffer =>
  chooseInstallOffer({
    standalone: isRunningStandalone(),
    dialInCompleted: hasCompletedDialIn(),
    dismissed: isInstallDismissed(),
    hasDeferredPrompt: getDeferredPrompt() !== null,
    ios: isIosBrowser(),
  });

/**
 * Offers to install the app, once, after a dial-in has been completed.
 * All of the "when" lives in installPrompt.ts; this is the "how".
 */
const InstallPrompt: React.FC = () => {
  const [offer, setOffer] = useState<InstallOffer>(currentOffer);

  useEffect(() => {
    const reevaluate = () => setOffer(currentOffer());
    // Two independent triggers: the user finishing their first dial-in,
    // and Chromium getting round to handing over the deferred event.
    // Either can arrive last, so both re-ask the same question.
    window.addEventListener(DIAL_IN_COMPLETED_EVENT, reevaluate);
    window.addEventListener(INSTALL_AVAILABLE_EVENT, reevaluate);
    return () => {
      window.removeEventListener(DIAL_IN_COMPLETED_EVENT, reevaluate);
      window.removeEventListener(INSTALL_AVAILABLE_EVENT, reevaluate);
    };
  }, []);

  const decline = useCallback(() => {
    // A "no" is remembered. Being asked twice is what makes install
    // prompts feel like adware.
    dismissInstall();
    setOffer("none");
  }, []);

  const install = useCallback(async () => {
    const event = getDeferredPrompt();
    setOffer("none");
    if (!event) return;
    // Spent either way: a deferred prompt can only be shown once, and a
    // declined one must not be re-offered.
    clearDeferredPrompt();
    dismissInstall();
    try {
      await event.prompt();
    } catch (error) {
      console.error("Install prompt failed:", error);
    }
  }, []);

  if (offer === "none") return null;

  return (
    <Snackbar
      open
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ mb: { xs: 8, md: 2 } }}
    >
      <Alert
        severity="info"
        variant="outlined"
        icon={
          offer === "instructions" ? (
            <IosShareIcon fontSize="inherit" />
          ) : undefined
        }
        sx={{ backgroundColor: "surface.raised", maxWidth: 420 }}
        action={
          <>
            {offer === "prompt" && (
              <Button size="small" color="inherit" onClick={install}>
                Install
              </Button>
            )}
            <Button size="small" color="inherit" onClick={decline}>
              {offer === "prompt" ? "Not now" : "Got it"}
            </Button>
          </>
        }
      >
        <Typography variant="body2">
          {offer === "prompt"
            ? "Add VISOR to your home screen and your loadouts dial in without a signal."
            : "Add VISOR to your home screen — tap Share, then Add to Home Screen — and your loadouts dial in without a signal."}
        </Typography>
      </Alert>
    </Snackbar>
  );
};

export default InstallPrompt;
