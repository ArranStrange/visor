// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
} from "@testing-library/react";
import FilmSimSettingsForm from "../FilmSimSettingsForm";
import {
  kelvinOf,
  kelvinValue,
} from "@/features/film-sims/utils/filmSimSettings";
import type { FilmSimSettings } from "@/features/film-sims/types/filmSim";

const base = {
  filmSimulation: "CLASSIC_CHROME",
  whiteBalance: "AUTO",
  wbShift: { r: 0, b: 0 },
  dynamicRange: null,
  color: 0,
  sharpness: 0,
  highlight: 0,
  shadow: 0,
  noiseReduction: 0,
  grainEffect: "OFF",
  clarity: 0,
} as unknown as FilmSimSettings;

const renderForm = (whiteBalance: string) => {
  const onSettingChange = vi.fn();
  render(
    <FilmSimSettingsForm
      settings={{ ...base, whiteBalance }}
      onSettingChange={onSettingChange}
    />
  );
  return onSettingChange;
};

afterEach(cleanup);

describe("kelvin white balance", () => {
  it("reads and writes the stored form", () => {
    expect(kelvinOf("5300K")).toBe(5300);
    expect(kelvinOf("AUTO")).toBeNull();
    expect(kelvinValue(6012)).toBe("6012K");
    expect(kelvinValue(90000)).toBe("10000K");
    expect(kelvinValue(100)).toBe("2500K");
  });

  it("shows a stored 5300K as Color Temperature at 5300", () => {
    renderForm("5300K");
    expect(screen.getByText("Color Temperature (K)")).toBeTruthy();
    expect((screen.getByLabelText("Kelvin") as HTMLInputElement).value).toBe(
      "5300"
    );
  });

  it("saves a typed temperature as NNNNK", () => {
    const onSettingChange = renderForm("5300K");
    const field = screen.getByLabelText("Kelvin");
    fireEvent.change(field, { target: { value: "6000" } });
    fireEvent.blur(field);
    expect(onSettingChange).toHaveBeenCalledWith(
      "settings.whiteBalance",
      "6000K"
    );
  });

  it("has no Kelvin field for other white balances, and picks a default", () => {
    const onSettingChange = renderForm("AUTO");
    expect(screen.queryByLabelText("Kelvin")).toBeNull();

    const wb = screen
      .getByText("White Balance")
      .closest(".MuiFormControl-root");
    fireEvent.mouseDown(within(wb as HTMLElement).getByRole("combobox"));
    fireEvent.click(
      within(screen.getByRole("listbox")).getByText("Color Temperature (K)")
    );
    expect(onSettingChange).toHaveBeenCalledWith(
      "settings.whiteBalance",
      "5500K"
    );
  });
});
