// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  DIAL_IN_COMPLETED_EVENT,
  DIAL_IN_COMPLETED_KEY,
  INSTALL_DISMISSED_KEY,
  type InstallOfferInputs,
  chooseInstallOffer,
  dismissInstall,
  hasCompletedDialIn,
  isInstallDismissed,
  isIosBrowser,
  isRunningStandalone,
  recordDialInCompleted,
} from "@/features/pwa/utils/installPrompt";

/** The case where the offer is warranted; each test spoils one thing. */
const offerable: InstallOfferInputs = {
  standalone: false,
  dialInCompleted: true,
  dismissed: false,
  hasDeferredPrompt: true,
  ios: false,
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("chooseInstallOffer", () => {
  it("offers the native prompt once a dial-in has been completed", () => {
    expect(chooseInstallOffer(offerable)).toBe("prompt");
  });

  it("stays silent when the app is already running standalone", () => {
    expect(chooseInstallOffer({ ...offerable, standalone: true })).toBe("none");
  });

  it("stays silent on iOS when the app is already installed", () => {
    expect(
      chooseInstallOffer({
        ...offerable,
        standalone: true,
        hasDeferredPrompt: false,
        ios: true,
      })
    ).toBe("none");
  });

  it("stays silent before the first dial-in is finished", () => {
    // The point of the whole module: arriving at the site is not a
    // reason to be asked to install it.
    expect(chooseInstallOffer({ ...offerable, dialInCompleted: false })).toBe(
      "none"
    );
  });

  it("stays silent on iOS before the first dial-in is finished", () => {
    expect(
      chooseInstallOffer({
        ...offerable,
        dialInCompleted: false,
        hasDeferredPrompt: false,
        ios: true,
      })
    ).toBe("none");
  });

  it("does not ask again after a dismissal", () => {
    expect(chooseInstallOffer({ ...offerable, dismissed: true })).toBe("none");
  });

  it("falls back to Share-sheet instructions on iOS, which fires no event", () => {
    expect(
      chooseInstallOffer({ ...offerable, hasDeferredPrompt: false, ios: true })
    ).toBe("instructions");
  });

  it("stays silent on a browser that offers neither route", () => {
    expect(chooseInstallOffer({ ...offerable, hasDeferredPrompt: false })).toBe(
      "none"
    );
  });
});

describe("install prompt state", () => {
  it("starts with no completed dial-in and no dismissal", () => {
    expect(hasCompletedDialIn()).toBe(false);
    expect(isInstallDismissed()).toBe(false);
  });

  it("records a completed dial-in and announces it", () => {
    const listener = vi.fn();
    window.addEventListener(DIAL_IN_COMPLETED_EVENT, listener);

    recordDialInCompleted();

    expect(hasCompletedDialIn()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(DIAL_IN_COMPLETED_EVENT, listener);
  });

  it("remembers a dismissal", () => {
    dismissInstall();

    expect(isInstallDismissed()).toBe(true);
  });

  it("treats a junk stored value as unset rather than as a yes", () => {
    localStorage.setItem(DIAL_IN_COMPLETED_KEY, "yes");
    localStorage.setItem(INSTALL_DISMISSED_KEY, "1");

    expect(hasCompletedDialIn()).toBe(false);
    expect(isInstallDismissed()).toBe(false);
  });

  it("survives storage that throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });

    expect(hasCompletedDialIn()).toBe(false);
    expect(() => dismissInstall()).not.toThrow();
  });
});

describe("environment detection", () => {
  it("reads standalone from the display-mode media query", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({ matches: query === "(display-mode: standalone)" }) as MediaQueryList
    );

    expect(isRunningStandalone()).toBe(true);
  });

  it("reads standalone from navigator.standalone on iOS", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      () => ({ matches: false }) as MediaQueryList
    );
    Object.defineProperty(navigator, "standalone", {
      value: true,
      configurable: true,
    });

    expect(isRunningStandalone()).toBe(true);

    Reflect.deleteProperty(navigator, "standalone");
  });

  it("is not standalone in a plain browser tab", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      () => ({ matches: false }) as MediaQueryList
    );

    expect(isRunningStandalone()).toBe(false);
  });

  it("detects iOS by Safari's own property plus touch, not a UA string", () => {
    Object.defineProperty(navigator, "standalone", {
      value: false,
      configurable: true,
    });
    Object.defineProperty(navigator, "maxTouchPoints", {
      value: 5,
      configurable: true,
    });

    expect(isIosBrowser()).toBe(true);

    Reflect.deleteProperty(navigator, "standalone");
  });

  it("does not treat desktop Safari as iOS", () => {
    Object.defineProperty(navigator, "standalone", {
      value: false,
      configurable: true,
    });
    Object.defineProperty(navigator, "maxTouchPoints", {
      value: 0,
      configurable: true,
    });

    expect(isIosBrowser()).toBe(false);

    Reflect.deleteProperty(navigator, "standalone");
  });

  it("does not treat a touch-capable non-Safari browser as iOS", () => {
    Object.defineProperty(navigator, "maxTouchPoints", {
      value: 5,
      configurable: true,
    });

    expect(isIosBrowser()).toBe(false);
  });
});
