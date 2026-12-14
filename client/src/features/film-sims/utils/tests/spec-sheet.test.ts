import { describe, it, expect } from "vitest";
import { filmSimulationLabel, specRows } from "../specSheet";

describe("specRows", () => {
  it("lays out a recipe like the camera menu", () => {
    expect(
      specRows({
        filmSimulation: "CLASSIC_CHROME",
        dynamicRange: 400,
        whiteBalance: "AUTO",
        highlight: -1,
        shadow: 0,
        color: 2,
        grainEffect: "WEAK",
      })
    ).toEqual([
      { label: "DR", value: "400" },
      { label: "WB", value: "Auto" },
      { label: "Highlight", value: "−1" },
      { label: "Shadow", value: "0" },
      { label: "Color", value: "+2" },
      { label: "Grain", value: "Weak" },
    ]);
  });

  it("keeps Kelvin white balance and DR Auto", () => {
    const rows = specRows({ dynamicRange: null, whiteBalance: "5300k" });
    expect(rows).toEqual([
      { label: "DR", value: "Auto" },
      { label: "WB", value: "5300K" },
    ]);
  });

  it("leaves out settings the query didn't ask for", () => {
    expect(specRows({ filmSimulation: "ACROS_G" })).toEqual([]);
    expect(specRows(null)).toEqual([]);
  });
});

describe("filmSimulationLabel", () => {
  it("names the film simulation", () => {
    expect(filmSimulationLabel("ACROS_G")).toBe("Acros +G");
    expect(filmSimulationLabel(null)).toBeNull();
  });
});
