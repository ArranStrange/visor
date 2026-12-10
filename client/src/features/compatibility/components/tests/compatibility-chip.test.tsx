// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import CompatibilityChip from "../CompatibilityChip";

const mockCamera = vi.hoisted(() => ({ cameraKeys: [] as string[] }));

vi.mock("@/context/CameraContext", () => ({
  useCamera: () => mockCamera,
}));

afterEach(() => {
  cleanup();
  mockCamera.cameraKeys = [];
});

const status = () =>
  screen.getByTestId("compatibility-chip").getAttribute("data-status");

describe("CompatibilityChip", () => {
  it("renders nothing when no camera is set", () => {
    render(<CompatibilityChip settings={{ clarity: -2 }} />);

    // An "unchecked" chip on every card would be noise, not information.
    expect(screen.queryByTestId("compatibility-chip")).toBeNull();
  });

  it("renders the unverified state when explicitly asked to", () => {
    render(<CompatibilityChip settings={{ clarity: -2 }} showUnverified />);

    expect(status()).toBe("UNVERIFIED");
    expect(screen.getByText("Not checked")).toBeTruthy();
  });

  it("labels a recipe the body can fully shoot", () => {
    mockCamera.cameraKeys = ["xt5"];
    render(
      <CompatibilityChip
        settings={{ clarity: -2, filmSimulation: "CLASSIC CHROME" }}
        compatibleSensors={["X-Trans V"]}
      />
    );

    expect(status()).toBe("FITS");
    expect(screen.getByText("Fits X-T5")).toBeTruthy();
  });

  it("labels settings the body can't apply", () => {
    mockCamera.cameraKeys = ["xt2"];
    render(<CompatibilityChip settings={{ clarity: -2 }} />);

    expect(status()).toBe("PARTIAL");
    expect(screen.getByText("Partly fits X-T2")).toBeTruthy();
  });

  it("labels a film simulation the body doesn't have", () => {
    mockCamera.cameraKeys = ["xt2"];
    render(<CompatibilityChip settings={{ filmSimulation: "CLASSIC NEG" }} />);

    expect(status()).toBe("INCOMPATIBLE");
    expect(screen.getByText("Not on X-T2")).toBeTruthy();
  });

  it("labels a recipe written for another generation", () => {
    mockCamera.cameraKeys = ["xt5"];
    render(
      <CompatibilityChip
        settings={{ filmSimulation: "CLASSIC CHROME" }}
        compatibleSensors={["GFX"]}
      />
    );

    expect(status()).toBe("FITS_WITH_SUBSTITUTIONS");
    expect(screen.getByText("Fits X-T5, with tweaks")).toBeTruthy();
  });

  it("names the one camera of several that can shoot it", () => {
    mockCamera.cameraKeys = ["xt2", "xt5"];
    render(<CompatibilityChip settings={{ filmSimulation: "CLASSIC NEG" }} />);

    expect(status()).toBe("FITS");
    expect(screen.getByText("Fits X-T5")).toBeTruthy();
  });

  it("says so when none of the cameras can shoot it", () => {
    mockCamera.cameraKeys = ["xt2", "xe2"];
    render(<CompatibilityChip settings={{ filmSimulation: "CLASSIC NEG" }} />);

    expect(status()).toBe("INCOMPATIBLE");
    expect(screen.getByText("Not on your cameras")).toBeTruthy();
  });
});
