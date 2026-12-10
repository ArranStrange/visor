import { describe, it, expect } from "vitest";
import { getMultiCameraVerdict, nameCameras } from "../multiCamera";

const classicNeg = { settings: { filmSimulation: "CLASSIC NEG" } };

describe("nameCameras", () => {
  it("joins two names and shortens a longer list", () => {
    expect(nameCameras(["X-T3"])).toBe("X-T3");
    expect(nameCameras(["X-T3", "X100VI"])).toBe("X-T3 & X100VI");
    expect(nameCameras(["X-T3", "X100VI", "X-E4"])).toBe("X-T3 +2");
  });
});

describe("getMultiCameraVerdict", () => {
  it("is unverified with no cameras", () => {
    const verdict = getMultiCameraVerdict([], classicNeg);

    expect(verdict.status).toBe("UNVERIFIED");
    expect(verdict.perCamera).toEqual([]);
  });

  it("shows the best verdict and names the cameras that get it", () => {
    const verdict = getMultiCameraVerdict(["xt2", "xt5", "x100vi"], classicNeg);

    expect(verdict.status).toBe("FITS");
    expect(verdict.bestCameras).toEqual(["X-T5", "X100VI"]);
    expect(verdict.label).toBe("Fits X-T5 & X100VI");
  });

  it("keeps every camera's own verdict, in the user's order", () => {
    const verdict = getMultiCameraVerdict(["xt2", "xt5"], classicNeg);

    expect(verdict.perCamera.map((entry) => entry.name)).toEqual([
      "X-T2",
      "X-T5",
    ]);
    expect(verdict.perCamera[0].verdict.status).toBe("INCOMPATIBLE");
    expect(verdict.perCamera[1].verdict.status).toBe("FITS");
  });

  it("names the single camera when it can't shoot the look", () => {
    expect(getMultiCameraVerdict(["xt2"], classicNeg).label).toBe(
      "Not on X-T2"
    );
  });
});
