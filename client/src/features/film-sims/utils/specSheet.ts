import {
  FILM_SIMULATION_OPTIONS,
  GRAIN_EFFECT_OPTIONS,
  WHITE_BALANCE_OPTIONS,
} from "./filmSimSettings";

/** The settings a card can be sent; each query picks its own subset. */
export interface SpecSheetSettings {
  filmSimulation?: string | null;
  dynamicRange?: number | null;
  whiteBalance?: string | null;
  highlight?: number | null;
  shadow?: number | null;
  color?: number | null;
  grainEffect?: string | null;
  sharpness?: number | null;
  noiseReduction?: number | null;
  clarity?: number | null;
  colorChromeEffect?: string | null;
  colorChromeFxBlue?: string | null;
  wbShift?: { r?: number | null; b?: number | null } | null;
}

export interface SpecRow {
  label: string;
  value: string;
  /** Fine-tuning rather than the look; the first to go on a small card. */
  detail?: boolean;
}

const labelFor = (
  options: { value: string | number | null; label: string }[],
  value: string | null | undefined
) => options.find((option) => option.value === value)?.label;

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** "STRONG" → "Strong", for values the option lists don't name. */
const titleCase = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");

/** The film simulation's display name, e.g. "Classic Chrome". */
export const filmSimulationLabel = (value: string | null | undefined) =>
  value ? (labelFor(FILM_SIMULATION_OPTIONS, value) ?? titleCase(value)) : null;

const isOn = (value: string | null | undefined) =>
  Boolean(value) && value !== "OFF";

/**
 * The recipe's in-camera settings as label/value rows, in camera-menu
 * order. A setting the query didn't ask for (undefined) is left out rather
 * than shown as blank; DR null is a real value (Auto).
 *
 * Settings every body has always show. Those only newer bodies have
 * (clarity, Color Chrome, FX Blue) and the WB shift show only when the
 * recipe sets them, so an older recipe's card isn't padded with zeros.
 */
export const specRows = (settings: SpecSheetSettings | null | undefined) => {
  if (!settings) return [];
  const rows: SpecRow[] = [];

  if (settings.dynamicRange !== undefined) {
    rows.push({
      label: "DR",
      value:
        settings.dynamicRange === null ? "Auto" : `${settings.dynamicRange}`,
    });
  }
  if (settings.whiteBalance) {
    rows.push({
      label: "WB",
      value:
        labelFor(WHITE_BALANCE_OPTIONS, settings.whiteBalance) ??
        // Kelvin values are stored as written, e.g. "5300K".
        (/^\d+K$/i.test(settings.whiteBalance)
          ? settings.whiteBalance.toUpperCase()
          : titleCase(settings.whiteBalance)),
    });
  }
  const shiftR = settings.wbShift?.r ?? 0;
  const shiftB = settings.wbShift?.b ?? 0;
  if (shiftR !== 0 || shiftB !== 0) {
    rows.push({
      label: "WB shift",
      value: `R${signed(shiftR)} B${signed(shiftB)}`,
      detail: true,
    });
  }
  const tone: Array<[string, number | null | undefined]> = [
    ["Highlight", settings.highlight],
    ["Shadow", settings.shadow],
    ["Color", settings.color],
  ];
  for (const [label, value] of tone) {
    if (typeof value === "number") rows.push({ label, value: signed(value) });
  }
  if (settings.grainEffect) {
    rows.push({
      label: "Grain",
      value:
        labelFor(GRAIN_EFFECT_OPTIONS, settings.grainEffect) ??
        titleCase(settings.grainEffect),
    });
  }
  if (isOn(settings.colorChromeEffect)) {
    rows.push({
      label: "Color Chrome",
      value: titleCase(settings.colorChromeEffect!),
      detail: true,
    });
  }
  if (isOn(settings.colorChromeFxBlue)) {
    rows.push({
      label: "CC FX Blue",
      value: titleCase(settings.colorChromeFxBlue!),
      detail: true,
    });
  }
  const detail: Array<[string, number | null | undefined]> = [
    ["Sharpness", settings.sharpness],
    ["Noise red.", settings.noiseReduction],
  ];
  for (const [label, value] of detail) {
    if (typeof value === "number")
      rows.push({ label, value: signed(value), detail: true });
  }
  if (typeof settings.clarity === "number" && settings.clarity !== 0) {
    rows.push({
      label: "Clarity",
      value: signed(settings.clarity),
      detail: true,
    });
  }

  return rows;
};
