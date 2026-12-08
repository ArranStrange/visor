// Turns a LightCraft develop-settings object into a Lightroom / Camera Raw
// preset (.xmp with crs: tags), the format Visor's preset upload reads.
//
// LightCraft's sliders mirror Lightroom's, so most fields map one to one.
// Curves are 0..1 in LightCraft and 0..255 in Lightroom. LightCraft's own
// camera profiles have no Lightroom equivalent, so presets leave the
// profile alone (Adobe Color), as the looks were built on LightCraft's
// default "Color" profile.

const crypto = require("crypto");

const BANDS = ["red", "orange", "yellow", "green", "aqua", "blue", "purple", "magenta"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const signed = (n) => {
  const v = Number(n) || 0;
  return v > 0 ? `+${v}` : String(v);
};
const ev = (n) => {
  const v = Number(n) || 0;
  return v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2);
};
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const curvePoints = (points) => {
  if (!points || points.length === 0) return null;
  return points.map(({ x, y }) => [Math.round(x * 255), Math.round(y * 255)]);
};

const seq = (name, points) =>
  `   <crs:${name}>\n    <rdf:Seq>\n${points
    .map(([x, y]) => `     <rdf:li>${x}, ${y}</rdf:li>`)
    .join("\n")}\n    </rdf:Seq>\n   </crs:${name}>`;

/**
 * @param {object} lc   LightCraft develop settings (partial is fine)
 * @param {object} meta {name, group}
 * @returns {string} the .xmp file contents
 */
function toXmp(lc, { name, group = "Visor" }) {
  const light = lc.light || {};
  const color = lc.color || {};
  const effects = lc.effects || {};
  const mixer = lc.mixer || {};
  const grading = lc.grading || {};
  const grain = lc.grain || {};
  const vignette = lc.vignette || {};
  const bw = lc.treatment === "bw";

  const attrs = {
    PresetType: "Normal",
    Cluster: "",
    UUID: crypto.createHash("md5").update(name).digest("hex").toUpperCase(),
    SupportsAmount: "True",
    SupportsColor: "True",
    SupportsMonochrome: "True",
    SupportsHighDynamicRange: "True",
    SupportsNormalDynamicRange: "True",
    SupportsSceneReferred: "True",
    SupportsOutputReferred: "True",
    Version: "15.4",
    ProcessVersion: "11.0",
    Exposure2012: ev(light.exposure),
    Contrast2012: signed(light.contrast),
    Highlights2012: signed(light.highlights),
    Shadows2012: signed(light.shadows),
    Whites2012: signed(light.whites),
    Blacks2012: signed(light.blacks),
    Texture: signed(effects.texture),
    Clarity2012: signed(effects.clarity),
    Dehaze: signed(effects.dehaze),
    Vibrance: signed(color.vibrance),
    Saturation: signed(color.saturation),
    ConvertToGrayscale: bw ? "True" : "False",
  };

  for (const band of BANDS) {
    const b = mixer[band] || {};
    attrs[`HueAdjustment${cap(band)}`] = signed(b.hue);
    attrs[`SaturationAdjustment${cap(band)}`] = signed(b.sat);
    attrs[`LuminanceAdjustment${cap(band)}`] = signed(b.lum);
  }

  if (bw) {
    const mix = lc.bw_mix || {};
    for (const band of BANDS) attrs[`GrayMixer${cap(band)}`] = signed(mix[band]);
  }

  const zone = (z) => grading[z] || {};
  attrs.ColorGradeShadowHue = String(zone("shadows").hue || 0);
  attrs.ColorGradeShadowSat = String(zone("shadows").sat || 0);
  attrs.ColorGradeShadowLum = signed(zone("shadows").lum);
  attrs.ColorGradeMidtoneHue = String(zone("midtones").hue || 0);
  attrs.ColorGradeMidtoneSat = String(zone("midtones").sat || 0);
  attrs.ColorGradeMidtoneLum = signed(zone("midtones").lum);
  attrs.ColorGradeHighlightHue = String(zone("highlights").hue || 0);
  attrs.ColorGradeHighlightSat = String(zone("highlights").sat || 0);
  attrs.ColorGradeHighlightLum = signed(zone("highlights").lum);
  attrs.ColorGradeGlobalHue = String(zone("global").hue || 0);
  attrs.ColorGradeGlobalSat = String(zone("global").sat || 0);
  attrs.ColorGradeGlobalLum = signed(zone("global").lum);
  attrs.ColorGradeBlending = String(grading.blending ?? 50);
  attrs.ColorGradeBalance = signed(grading.balance);
  // The older split-toning fields, which Lightroom keeps in step with
  // colour grading and which some tools (Visor included) still read.
  attrs.SplitToningShadowHue = attrs.ColorGradeShadowHue;
  attrs.SplitToningShadowSaturation = attrs.ColorGradeShadowSat;
  attrs.SplitToningHighlightHue = attrs.ColorGradeHighlightHue;
  attrs.SplitToningHighlightSaturation = attrs.ColorGradeHighlightSat;
  attrs.SplitToningBalance = attrs.ColorGradeBalance;

  if (grain.amount) {
    attrs.GrainAmount = String(grain.amount);
    attrs.GrainSize = String(grain.size ?? 25);
    attrs.GrainFrequency = String(grain.roughness ?? 50);
  }

  if (vignette.amount) {
    attrs.PostCropVignetteAmount = signed(vignette.amount);
    attrs.PostCropVignetteMidpoint = String(vignette.midpoint ?? 50);
    attrs.PostCropVignetteFeather = String(vignette.feather ?? 50);
    attrs.PostCropVignetteRoundness = signed(vignette.roundness);
    attrs.PostCropVignetteStyle = "1";
    attrs.PostCropVignetteHighlightContrast = "0";
  }

  const curve = lc.curve || {};
  const master = curvePoints(curve.master);
  const red = curvePoints(curve.red);
  const green = curvePoints(curve.green);
  const blue = curvePoints(curve.blue);
  const identity = [[0, 0], [255, 255]];
  const anyCurve = master || red || green || blue;
  attrs.ToneCurveName2012 = anyCurve ? "Custom" : "Linear";
  attrs.HasSettings = "True";

  const attrLines = Object.entries(attrs)
    .map(([k, v]) => `   crs:${k}="${esc(v)}"`)
    .join("\n");

  const curves = anyCurve
    ? [
        seq("ToneCurvePV2012", master || identity),
        seq("ToneCurvePV2012Red", red || identity),
        seq("ToneCurvePV2012Green", green || identity),
        seq("ToneCurvePV2012Blue", blue || identity),
      ].join("\n")
    : "";

  return `<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0-c000 1.000000, 0000/00/00-00:00:00        ">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
${attrLines}>
   <crs:Name>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">${esc(name)}</rdf:li>
    </rdf:Alt>
   </crs:Name>
   <crs:Group>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">${esc(group)}</rdf:li>
    </rdf:Alt>
   </crs:Group>
${curves}
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
`;
}

module.exports = { toXmp };
