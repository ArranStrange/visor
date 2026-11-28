// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { TOKEN_KEY, USER_KEY, clearSession } from "../session-storage";

const CAMERA_KEY = "visor_primary_camera";
const OFFLINE_KEY = "visor_offline_loadouts";

/**
 * The bug this guards: account-scoped keys were cleared in AuthContext.logout
 * but not in the force-logout path, and not on login at all. On a shared phone
 * that means the next person to sign in can be shown the previous person's
 * wallet whenever their own request fails.
 */
describe("clearSession", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const seedAccountData = () => {
    localStorage.setItem(TOKEN_KEY, "a-token");
    localStorage.setItem(USER_KEY, JSON.stringify({ id: "1" }));
    localStorage.setItem(CAMERA_KEY, "X-T5");
    localStorage.setItem(
      OFFLINE_KEY,
      JSON.stringify({ version: 1, savedAt: Date.now(), loadouts: [] })
    );
  };

  it("removes every key that belongs to the account", () => {
    seedAccountData();

    clearSession();

    for (const key of [TOKEN_KEY, USER_KEY, CAMERA_KEY, OFFLINE_KEY]) {
      expect(localStorage.getItem(key), `${key} should be gone`).toBeNull();
    }
  });

  it("leaves this browser's own breadcrumbs alone", () => {
    // These record what the browser has already been asked, not who is signed
    // in. Clearing them would re-nag the same person to install the app every
    // time they signed out and back in.
    localStorage.setItem("visor_dial_in_completed", "true");
    localStorage.setItem("visor_install_dismissed", "true");
    seedAccountData();

    clearSession();

    expect(localStorage.getItem("visor_dial_in_completed")).toBe("true");
    expect(localStorage.getItem("visor_install_dismissed")).toBe("true");
  });

  it("is safe to call when there is nothing stored", () => {
    expect(() => clearSession()).not.toThrow();
  });

  it("does not throw when storage itself is unavailable", () => {
    // Private mode and blocked site data both throw on access.
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    });

    expect(() => clearSession()).not.toThrow();

    if (original) Object.defineProperty(window, "localStorage", original);
  });
});
