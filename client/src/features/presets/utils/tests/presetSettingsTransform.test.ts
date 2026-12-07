// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { parseXmpContent } from "@/features/settings/utils/settingsParser";
import { buildSettingsForBackend } from "@/features/presets/utils/presetSettingsTransform";

const xmp = (attrs: string) => `<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
   ${attrs}/>
 </rdf:RDF>
</x:xmpmeta>`;

const upload = (attrs: string) =>
  buildSettingsForBackend(parseXmpContent(xmp(attrs)));

describe("buildSettingsForBackend", () => {
  it("keeps Texture as texture and Sharpness as sharpening", () => {
    const settings = upload('crs:Texture="+6" crs:Sharpness="35"');

    expect(settings.texture).toBe(600);
    expect(settings.sharpening).toBe(3500);
  });

  it("keeps hue, saturation and luminance for all eight color mixer bands", () => {
    const bands = [
      "Red",
      "Orange",
      "Yellow",
      "Green",
      "Aqua",
      "Blue",
      "Purple",
      "Magenta",
    ];
    const attrs = bands
      .map(
        (band, i) =>
          `crs:HueAdjustment${band}="${i + 1}" ` +
          `crs:SaturationAdjustment${band}="${-(i + 1)}" ` +
          `crs:LuminanceAdjustment${band}="${i + 10}"`
      )
      .join(" ");

    const { colorAdjustments } = upload(attrs);

    bands.forEach((band, i) => {
      const key = band.toLowerCase() as keyof typeof colorAdjustments;
      expect(colorAdjustments[key]).toEqual({
        hue: (i + 1) * 100,
        saturation: -(i + 1) * 100,
        luminance: (i + 10) * 100,
      });
    });
  });

  it("defaults missing bands and texture to zero", () => {
    const settings = upload('crs:Contrast2012="+15"');

    expect(settings.contrast).toBe(1500);
    expect(settings.texture).toBe(0);
    expect(settings.colorAdjustments.aqua).toEqual({
      hue: 0,
      saturation: 0,
      luminance: 0,
    });
  });
});
