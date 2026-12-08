// What the LightCraft seed creates on Visor: six photographers, the looks
// they post, lists that mix their work, and a little conversation.
//
// Images are file names under ./images (exported from LightCraft). Presets
// carry the settings Visor's own upload parser reads from ./xmp.

const users = [
  {
    key: "mariana",
    username: "mariana.lx",
    bio: "Street and light in Lisbon. JPEGs straight off an X100V.",
    instagram: "@mariana.lx",
    cameras: ["Fujifilm X100V"],
    primaryCamera: "X100V",
  },
  {
    key: "claire",
    username: "claire.frames",
    bio: "Portraits in Paris on the little Fuji. Film colour, no fuss.",
    instagram: "@claire.frames",
    cameras: ["Fujifilm X100VI", "Fujifilm X100V"],
    primaryCamera: "X100VI",
  },
  {
    key: "tom",
    username: "tomwhitlock",
    bio: "Portrait photographer. Gardens, soft light, long lenses.",
    instagram: "@tomwhitlock",
    cameras: ["Canon EOS R5"],
  },
  {
    key: "sofia",
    username: "sofia.reyes",
    bio: "Portraits and summer colour. Shooting Canon and Nikon side by side.",
    instagram: "@sofia.reyes",
    cameras: ["Canon EOS R6 Mark II", "Nikon Z6III"],
  },
  {
    key: "ewan",
    username: "ewan.north",
    bio: "Lochs, hills and old stone. Mostly UK landscapes, mostly grey skies.",
    instagram: "@ewan.north",
    cameras: ["Sony A7 V", "Canon EOS R6 Mark II"],
  },
  {
    key: "luca",
    username: "luca.alto",
    bio: "Travelling light through the Alps with a Lumix S9.",
    instagram: "@luca.alto",
    cameras: ["Panasonic Lumix S9"],
  },
];

const presets = [
  {
    key: "rose-pastel",
    owner: "tom",
    title: "Rose Pastel",
    description:
      "An airy, pink-leaning portrait look. Lifted shadows and softened greens keep busy garden backgrounds calm, and skin stays light and clean.",
    notes:
      "Built for overcast or open-shade portraits. On harsh sun, pull Highlights a little further. Works best when the subject is in front of foliage or flowers.",
    tags: ["portrait", "pastel", "soft", "spring"],
    before: "123A1545.jpg",
    after: "123A1545.jpg",
    samples: ["123A1700.jpg", "123A1827.jpg", "123A1864.jpg"],
  },
  {
    key: "warm-editorial",
    owner: "tom",
    title: "Warm Editorial",
    description:
      "Deeper contrast and a warm grade for portraits with a magazine feel. Greens go darker so the subject sits forward.",
    notes:
      "Start here, then nudge Exposure per shot. The vignette is light; drop it to 0 for tight crops.",
    tags: ["portrait", "warm", "editorial", "moody"],
    before: "123A1560.jpg",
    after: "123A1560.jpg",
    samples: ["123A1744.jpg", "123A1863.jpg", "123A1655.jpg"],
  },
  {
    key: "golden-summer",
    owner: "sofia",
    title: "Golden Summer",
    description:
      "Golden highlights over cool shadows, with rich film-like colour. Made for warm-weather portraits and holiday light.",
    notes:
      "Tested on Canon R6 II and Nikon Z6III files from the same shoot: both land close without extra tweaks.",
    tags: ["portrait", "golden hour", "film", "summer"],
    before: "DSC_1981.jpg",
    after: "DSC_1981.jpg",
    samples: ["3U2A3595.jpg", "3U2A3614.jpg", "DSC_1970.jpg"],
  },
  {
    key: "clean-skin",
    owner: "sofia",
    title: "Clean Skin",
    description:
      "A natural, bright portrait base: smoother skin, calm greens and a touch of warmth. Easy to build on.",
    notes:
      "Texture is pulled down for skin. For architecture or travel shots, set Texture back to 0.",
    tags: ["portrait", "natural", "clean", "skin tones"],
    before: "3U2A6979.jpg",
    after: "3U2A6979.jpg",
    samples: ["3U2A6930.jpg", "3U2A6989.jpg", "123A6987.jpg"],
  },
  {
    key: "highland-moody",
    owner: "ewan",
    title: "Highland Moody",
    description:
      "Dark, muted landscapes. Desaturated greens and yellows, cool shadows and a vignette for grey days by the water.",
    notes:
      "Best on flat, overcast raw files. On bright days, raise Exposure and back off Dehaze.",
    tags: ["landscape", "moody", "muted", "scotland"],
    before: "DSC00116.jpg",
    after: "DSC00116.jpg",
    samples: ["DSC00012.jpg", "DSC00150.jpg", "DSC00212.jpg", "DSC00270.jpg"],
  },
  {
    key: "matte-stone",
    owner: "ewan",
    title: "Matte Stone",
    description:
      "A faded, matte film look with warm stone and quiet blues. Good for old towns, bridges and soft afternoon light.",
    notes:
      "The matte comes from the tone curve. If blacks look too grey, lower the first curve point.",
    tags: ["landscape", "matte", "film", "architecture"],
    before: "3U2A6786.jpg",
    after: "3U2A6786.jpg",
    samples: ["3U2A6708.jpg", "3U2A6732.jpg", "3U2A6755.jpg"],
  },
  {
    key: "alpine-travel",
    owner: "luca",
    title: "Alpine Travel",
    description:
      "Clear and vivid travel colour: rich water and sky, crisp detail, without overcooking greens.",
    notes:
      "Made on Lumix S9 files. Pairs well with a polariser for lake shots.",
    tags: ["travel", "landscape", "vivid", "mountains"],
    before: "P1000018.jpg",
    after: "P1000018.jpg",
    samples: ["P1000005.jpg", "P1000209.jpg"],
  },
];

const filmSims = [
  {
    key: "lisbon-chrome",
    owner: "mariana",
    name: "Lisbon Chrome",
    description:
      "A Classic Chrome street recipe for bright southern light: muted colour, firm shadows and warm highlights on old stone.",
    notes:
      "Expose for the highlights; the recipe keeps shadows deep on purpose. In shade, try Shadow -1 instead of 0.",
    tags: ["street", "classic chrome", "travel", "city"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "CLASSIC_CHROME",
      dynamicRange: 200,
      whiteBalance: "DAYLIGHT",
      wbShift: { r: 2, b: -4 },
      highlight: -1,
      shadow: 0,
      color: -1,
      sharpness: 0,
      noiseReduction: -4,
      clarity: 0,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "STRONG",
      colorChromeFxBlue: "WEAK",
    },
    samples: ["DSCF2682.jpg", "DSCF2746.jpg", "DSCF3040.jpg", "DSCF3089.jpg"],
  },
  {
    key: "tejo-pastel",
    owner: "mariana",
    name: "Tejo Pastel",
    description:
      "Soft and bright, with lifted blacks and pale blues. For sunny waterfronts and white buildings.",
    notes: "Overexpose by +2/3. It falls apart a little in low light, which is part of the charm.",
    tags: ["pastel", "classic neg", "street", "bright"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "CLASSIC_NEG",
      dynamicRange: 400,
      whiteBalance: "AUTO",
      wbShift: { r: 1, b: -2 },
      highlight: -2,
      shadow: -2,
      color: 0,
      sharpness: -1,
      noiseReduction: -4,
      clarity: -2,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "OFF",
      colorChromeFxBlue: "OFF",
    },
    samples: ["DSCF2971.jpg", "DSCF2996.jpg", "DSCF3103.jpg"],
  },
  {
    key: "paris-portra",
    owner: "claire",
    name: "Paris Portra",
    description:
      "Warm negative-film skin tones with soft contrast and quiet greens. My everyday portrait recipe.",
    notes: "Auto WB with a warm shift does most of the work. Keep Color at +1 for skin.",
    tags: ["portrait", "warm", "pro neg", "film"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "PRO_NEG_HI",
      dynamicRange: 200,
      whiteBalance: "AUTO",
      wbShift: { r: 3, b: -4 },
      highlight: -1,
      shadow: -1,
      color: 1,
      sharpness: -2,
      noiseReduction: -4,
      clarity: -1,
      grainEffect: "WEAK_LARGE",
      colorChromeEffect: "WEAK",
      colorChromeFxBlue: "OFF",
    },
    samples: ["DSCF0118.jpg", "DSCF0280.jpg"],
  },
  {
    key: "acros-paris",
    owner: "claire",
    name: "Acros Paris",
    description:
      "Black and white with punch: deep blacks, bright skin and visible grain. For grey city days.",
    notes: "The red filter version darkens skies and lightens skin. Try +1 shadow for more bite.",
    tags: ["black and white", "acros", "portrait", "street"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "ACROS_R",
      dynamicRange: 100,
      whiteBalance: "AUTO",
      wbShift: { r: 0, b: 0 },
      highlight: 0,
      shadow: 1,
      color: 0,
      sharpness: 1,
      noiseReduction: -4,
      clarity: 2,
      grainEffect: "STRONG_SMALL",
      colorChromeEffect: "OFF",
      colorChromeFxBlue: "OFF",
    },
    samples: ["DSCF3290.jpg", "DSCF3303.jpg"],
  },
];

const lists = [
  {
    owner: "claire",
    name: "Golden-hour portraits",
    description: "Warm, soft portrait looks I keep coming back to.",
    presets: ["golden-summer", "warm-editorial", "clean-skin", "rose-pastel"],
    filmSims: ["paris-portra"],
  },
  {
    owner: "luca",
    name: "Fujifilm for travel",
    description: "Recipes that work straight out of camera on the road.",
    presets: [],
    filmSims: ["lisbon-chrome", "tejo-pastel", "paris-portra", "acros-paris"],
  },
  {
    owner: "tom",
    name: "Moody landscapes",
    description: "Grey skies, old stone and quiet colour.",
    presets: ["highland-moody", "matte-stone", "alpine-travel"],
    filmSims: [],
  },
  {
    owner: "ewan",
    name: "Street in Lisbon",
    description: "Everything I'd want for a week of walking around Lisbon.",
    presets: ["matte-stone"],
    filmSims: ["lisbon-chrome", "tejo-pastel"],
  },
];

// Replies on each item's own discussion (created by the upload), as
// [author, text]. Order matters: they post in this order.
const posts = {
  "rose-pastel": [
    ["sofia", "This is so pretty on foliage. Did you shoot these in open shade?"],
    ["tom", "Yes, overcast and under a tree line. In direct sun I'd pull Highlights to about -40."],
  ],
  "golden-summer": [
    ["claire", "Love how the Nikon and Canon files land so close with this."],
    ["sofia", "That was the whole point of the shoot! Same light, two cameras, one preset."],
  ],
  "highland-moody": [
    ["luca", "Tried this on some Dolomites shots from a rainy day. Works really well."],
  ],
  "lisbon-chrome": [
    ["claire", "Colour Chrome Strong plus Daylight WB is such a good combo for old buildings."],
    ["mariana", "Thank you! On cloudy days I switch WB to Auto and keep the shift."],
  ],
  "paris-portra": [
    ["tom", "Skin tones on the X100VI are lovely with this. Any tips for indoor light?"],
    ["claire", "Indoors I drop to DR100 and set WB to Auto White Priority, otherwise it goes too orange."],
  ],
  "matte-stone": [
    ["mariana", "Would this work on city shots too, not just landscapes?"],
    ["ewan", "Definitely, it's mostly the curve. Lisbon would suit it."],
  ],
};

// Who likes what (by user key), so counts aren't all zero.
const likes = {
  "rose-pastel": ["sofia", "claire", "luca"],
  "warm-editorial": ["claire", "ewan"],
  "golden-summer": ["claire", "tom", "mariana"],
  "clean-skin": ["tom", "claire"],
  "highland-moody": ["luca", "tom", "mariana"],
  "matte-stone": ["mariana", "luca"],
  "alpine-travel": ["ewan", "claire"],
  "lisbon-chrome": ["claire", "luca", "ewan", "tom"],
  "tejo-pastel": ["luca", "claire"],
  "paris-portra": ["mariana", "tom", "sofia"],
  "acros-paris": ["mariana", "ewan"],
};

module.exports = { users, presets, filmSims, lists, posts, likes };
