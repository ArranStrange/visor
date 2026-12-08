import { JSDOM } from "jsdom";
import fs from "node:fs";
import path from "node:path";
(globalThis as any).DOMParser = new JSDOM("").window.DOMParser;
const { parseXmpContent } = await import("@/features/settings/utils/settingsParser");
const { buildSettingsForBackend, buildToneCurveForBackend } = await import("@/features/presets/utils/presetSettingsTransform");
const dir = process.argv[2];
const out: Record<string, unknown> = {};
for (const f of fs.readdirSync(path.join(dir, "xmp"))) {
  const parsed = parseXmpContent(fs.readFileSync(path.join(dir, "xmp", f), "utf8"));
  const settings = buildSettingsForBackend(parsed);
  const toneCurve = buildToneCurveForBackend(parsed);
  const { colorGrading, ...rest } = settings as any;
  out[f.replace(/\.xmp$/, "")] = { settings: rest, toneCurve, colorGrading };
}
fs.writeFileSync(path.join(dir, "parsed-presets.json"), JSON.stringify(out, null, 1));
const m = out["Matte Stone"] as any;
console.log(Object.keys(out).length, "parsed");
console.log(JSON.stringify({ exp: m.settings.exposure, sh: m.settings.shadows, sat: m.settings.saturation, green: m.settings.colorAdjustments.green, grain: m.settings.grain, curve: m.toneCurve.rgb, cg: { sh: m.colorGrading.shadowHue, hs: m.colorGrading.highlightSat } }));
