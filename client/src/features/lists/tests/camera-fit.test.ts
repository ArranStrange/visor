import { describe, it, expect } from "vitest";
import { cameraFitLine, listCameraFit } from "../cameraFit";

const classicNeg = { settings: { filmSimulation: "CLASSIC_NEG" }, compatibleSensors: [] };
const classicChrome = { settings: { filmSimulation: "CLASSIC_CHROME" }, compatibleSensors: [] };

describe("listCameraFit", () => {
  it("counts the film sims the camera can shoot", () => {
    // The X-T1 predates Classic Negative.
    expect(listCameraFit([classicNeg, classicChrome], ["X-T1"])).toEqual({
      fits: 1,
      total: 2,
    });
    expect(listCameraFit([classicNeg, classicChrome], ["X100VI"])).toEqual({
      fits: 2,
      total: 2,
    });
  });

  it("counts a film sim as fitting when any of the cameras can shoot it", () => {
    expect(listCameraFit([classicNeg], ["X-T1", "X100VI"])).toEqual({
      fits: 1,
      total: 1,
    });
  });

  it("says nothing without a camera, film sims or their settings", () => {
    expect(listCameraFit([classicNeg], [])).toBeNull();
    expect(listCameraFit([], ["X-T3"])).toBeNull();
    expect(listCameraFit([{ compatibleSensors: [] }], ["X-T3"])).toBeNull();
  });
});

describe("cameraFitLine", () => {
  it("reads naturally for one, some and all", () => {
    expect(cameraFitLine({ fits: 3, total: 4 }, "X-T3")).toBe("3 of 4 film sims fit your X-T3");
    expect(cameraFitLine({ fits: 2, total: 2 }, "X-T3")).toBe("Both film sims fit your X-T3");
    expect(cameraFitLine({ fits: 4, total: 4 }, "X-T3")).toBe("All 4 film sims fit your X-T3");
    expect(cameraFitLine({ fits: 1, total: 1 }, "X-T3")).toBe("Its film sim fits your X-T3");
    expect(cameraFitLine({ fits: 0, total: 1 }, "X-T3 & X100VI")).toBe(
      "Its film sim doesn't fit your X-T3 & X100VI"
    );
  });
});
