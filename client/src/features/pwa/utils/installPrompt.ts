/**
 * When to offer installation, and how.
 *
 * The timing is the whole design: the offer waits until the user has
 * finished a dial-in. Someone who has just keyed a recipe into their
 * camera from this screen knows exactly what an installed, offline copy
 * of it is worth. Someone who landed on the home page thirty seconds ago
 * does not, and asking them is how install banners got their reputation.
 *
 * Storage is best-effort throughout. If localStorage throws, the worst
 * case is that the offer is skipped or repeats once — never a crash.
 */

export const DIAL_IN_COMPLETED_KEY = "visor_dial_in_completed";
export const INSTALL_DISMISSED_KEY = "visor_install_dismissed";

/** Fired when a dial-in reaches its done screen. */
export const DIAL_IN_COMPLETED_EVENT = "visor:dial-in-completed";
/** Fired when the browser hands us a deferred install prompt. */
export const INSTALL_AVAILABLE_EVENT = "visor:install-available";

/**
 * The Chromium-only event that lets a site choose its own moment. There
 * is no DOM lib type for it, and it is not a web standard.
 */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

/**
 * Start listening for the install event. Called from main.tsx rather
 * than a component: beforeinstallprompt fires during load, often before
 * React has mounted, and it only fires once.
 */
export const captureInstallPrompt = (): void => {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Without preventDefault, Chromium shows its own mini-infobar at its
    // own moment, which is the thing this module exists to avoid.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new CustomEvent(INSTALL_AVAILABLE_EVENT));
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
  });
};

export const getDeferredPrompt = (): BeforeInstallPromptEvent | null =>
  deferredPrompt;

export const clearDeferredPrompt = (): void => {
  // A deferred prompt can be used exactly once; holding a spent one
  // would make the button do nothing on a second press.
  deferredPrompt = null;
};

const readFlag = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === "true";
  } catch (error) {
    console.error("Error reading install prompt state:", error);
    return false;
  }
};

const writeFlag = (key: string): void => {
  try {
    localStorage.setItem(key, "true");
  } catch (error) {
    console.error("Error storing install prompt state:", error);
  }
};

export const hasCompletedDialIn = (): boolean =>
  readFlag(DIAL_IN_COMPLETED_KEY);

/** Record that a dial-in finished, and tell any listener it happened. */
export const recordDialInCompleted = (): void => {
  writeFlag(DIAL_IN_COMPLETED_KEY);
  window.dispatchEvent(new CustomEvent(DIAL_IN_COMPLETED_EVENT));
};

export const isInstallDismissed = (): boolean =>
  readFlag(INSTALL_DISMISSED_KEY);

/** Remember a "no". Asked once, answered once. */
export const dismissInstall = (): void => writeFlag(INSTALL_DISMISSED_KEY);

/**
 * True when the app is already installed and running from the home
 * screen — on Chromium via the display-mode media query, on iOS via the
 * non-standard navigator.standalone, which is the only signal Safari
 * gives.
 */
export const isRunningStandalone = (): boolean => {
  try {
    if (window.matchMedia("(display-mode: standalone)").matches) return true;
  } catch (error) {
    console.error("Error reading display mode:", error);
  }
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
};

/**
 * True on an iOS browser, which fires no beforeinstallprompt and has to
 * be told what to tap instead.
 *
 * This is feature detection, not a user-agent string match:
 * navigator.standalone exists only in Safari's WebKit, and iOS requires
 * every browser to use it, so a touch-capable Safari engine is an iOS
 * device. Desktop Safari has the property too, which is why
 * maxTouchPoints is part of the test.
 */
export const isIosBrowser = (): boolean => {
  try {
    return "standalone" in navigator && navigator.maxTouchPoints > 1;
  } catch (error) {
    console.error("Error detecting platform:", error);
    return false;
  }
};

export type InstallOffer = "prompt" | "instructions" | "none";

export interface InstallOfferInputs {
  /** Already installed — there is nothing to offer. */
  standalone: boolean;
  /** The user has finished at least one dial-in. */
  dialInCompleted: boolean;
  /** The user has already said no once. */
  dismissed: boolean;
  /** A beforeinstallprompt event is held and ready to fire. */
  hasDeferredPrompt: boolean;
  /** iOS, where installation is a manual Share-sheet affair. */
  ios: boolean;
}

/**
 * The whole decision, as one pure function, so the rules can be read and
 * tested without a browser.
 */
export const chooseInstallOffer = ({
  standalone,
  dialInCompleted,
  dismissed,
  hasDeferredPrompt,
  ios,
}: InstallOfferInputs): InstallOffer => {
  if (standalone) return "none";
  if (!dialInCompleted) return "none";
  if (dismissed) return "none";
  if (hasDeferredPrompt) return "prompt";
  if (ios) return "instructions";
  return "none";
};
