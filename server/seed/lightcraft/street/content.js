// Second LightCraft batch: street, travel and markets. Four new
// photographers join five from the first batch (existing: true).
//
// Presets were built in LightCraft on the natural photos (before = the
// untouched original, after/samples = LightCraft exports). Film sims use
// photos that already carried a finished look.
//
//   node seed/lightcraft/seed.js --batch street [--apply | --remove]

const users = [
  {
    key: "noor",
    username: "noor.walks",
    bio: "Istanbul by foot. Ferries, markets and the last hour of light.",
    instagram: "@noor.walks",
    cameras: ["Fujifilm X-T5"],
    primaryCamera: "X-T5",
  },
  {
    key: "kenji",
    username: "kenji.mono",
    bio: "Black and white only. Rainy pavements, quiet faces, a lot of walking.",
    instagram: "@kenji.mono",
    cameras: ["Fujifilm X-Pro3"],
    primaryCamera: "X-Pro3",
  },
  {
    key: "dani",
    username: "dani.alleys",
    bio: "Back streets after dark. Cinematic colour straight out of the camera.",
    instagram: "@dani.alleys",
    cameras: ["Fujifilm X-H2", "Sony A7 IV"],
    primaryCamera: "X-H2",
  },
  {
    key: "priya",
    username: "priya.travels",
    bio: "Always in the window seat. Travel, food stalls and everything in between.",
    instagram: "@priya.travels",
    cameras: ["Sony A7C II"],
  },
  { key: "mariana", username: "mariana.lx", existing: true },
  { key: "claire", username: "claire.frames", existing: true },
  { key: "ewan", username: "ewan.north", existing: true },
  { key: "luca", username: "luca.alto", existing: true },
  { key: "sofia", username: "sofia.reyes", existing: true },
];

const presets = [
  {
    key: "market-colour",
    owner: "priya",
    title: "Market Colour",
    description:
      "Rich, warm colour for food stalls and street markets. Reds and oranges get a little more life, blues calm down, and shadows open up under awnings.",
    notes:
      "Made for busy, mixed light under market canopies. If skin goes too orange, pull Orange saturation back to 0.",
    tags: ["street", "food", "travel", "warm"],
    before: "pexels-bilal-elfakir-873654828-19851895.jpg",
    after: "pexels-bilal-elfakir-873654828-19851895.jpg",
    samples: [
      "pexels-aksona-ezizova-393939160-41101406.jpg",
      "pexels-imshaamim-18072772.jpg",
      "pexels-maxed-raw-527582413-27246761.jpg",
      "pexels-meruyert-gonullu-6151970.jpg",
      "pexels-pooliwattano-p-2152580117-41095020.jpg",
      "pexels-yiming-tang-145491639-15955288.jpg",
    ],
  },
  {
    key: "window-seat",
    owner: "priya",
    title: "Window Seat",
    description:
      "Soft, airy colour for shots through a plane window. Haze is cut back, blues stay clean and the cabin edges stay dark.",
    notes:
      "Plane windows add a blue cast; the shadow grade balances it. Shoot close to the glass to avoid reflections.",
    tags: ["travel", "aerial", "airy", "soft"],
    before: "pexels-helen1-17645495.jpg",
    after: "pexels-helen1-17645495.jpg",
    samples: [
      "pexels-iamhogir-8467144.jpg",
      "pexels-julia-volk-6576271.jpg",
      "pexels-riccardofracca-13666692.jpg",
    ],
  },
  {
    key: "city-daylight",
    owner: "ewan",
    title: "City Daylight",
    description:
      "A gentle film fade for overcast city streets. Muted greens and yellows, warm brick and a little grain.",
    notes:
      "Built on grey-sky UK streets. On sunny days, raise Highlights to -20 and drop the grain.",
    tags: ["street", "city", "film", "muted"],
    before: "pexels-steven-higham-463643762-15652363.jpg",
    after: "pexels-steven-higham-463643762-15652363.jpg",
    samples: [
      "long-paved-path-beside-arches-viaduct-cloudy-sky.jpg",
      "man-with-backpack-walking-sidewalk.jpg",
      "pexels-bylukemiller-24589268.jpg",
      "pexels-eggsy-outis-2151852439-33076681.jpg",
      "pexels-ellie-burgin-1661546-26743678.jpg",
      "pexels-gabylopezph-20437693.jpg",
      "pexels-kokorevas-15520903.jpg",
      "pexels-sloumou-16870326.jpg",
      "pexels-sloumou-16870390.jpg",
    ],
  },
  {
    key: "forest-trail",
    owner: "luca",
    title: "Forest Trail",
    description:
      "Deep, earthy greens and cool shadows for walks in the woods and along rivers. Highlights held back so water keeps its detail.",
    notes:
      "The vignette is fairly strong; lower it for open landscapes. Works best on cloudy days under trees.",
    tags: ["landscape", "nature", "moody", "green"],
    before: "pexels-lenszone-36919190.jpg",
    after: "pexels-lenszone-36919190.jpg",
    samples: ["pexels-khantwal-468190405-39608040.jpg", "pexels-teguhsugi-6903930.jpg"],
  },
  {
    key: "concrete-paint",
    owner: "dani",
    title: "Concrete & Paint",
    description:
      "Gritty contrast for graffiti, stairwells and bare concrete. Texture and clarity pushed, colour pulled back except the paint.",
    notes:
      "Strong on purpose. For faces, halve Clarity and Texture.",
    tags: ["street", "urban", "gritty", "graffiti"],
    before: "pexels-yasu-miyashita-1483715-6497637.jpg",
    after: "pexels-yasu-miyashita-1483715-6497637.jpg",
    samples: [
      "pexels-ahcapture-29627651.jpg",
      "pexels-gin-311039220-29472736.jpg",
      "pexels-melike-2157605065-37165224.jpg",
      "pexels-patrick-jaksic-615183630-18672994.jpg",
      "pexels-joaquin-carfagna-3131171-20252202.jpg",
      "pexels-markus-winkler-1430818-11404209.jpg",
    ],
  },
  {
    key: "soft-street-portrait",
    owner: "claire",
    title: "Soft Street Portrait",
    description:
      "Warm, low-contrast portraits on the street. Lifted blacks, soft skin and quiet backgrounds so the person stands out.",
    notes:
      "Texture is lowered for skin. Pairs nicely with Paris Portra if you shoot JPEG and raw side by side.",
    tags: ["portrait", "street", "soft", "warm"],
    before:
      "woman-trendy-outfit-walks-street-near-ancient-buildings-looks-around-enjoys-free-time-strolls-urban-with-publicity-area-passes-beautiful-architecture.jpg",
    after:
      "woman-trendy-outfit-walks-street-near-ancient-buildings-looks-around-enjoys-free-time-strolls-urban-with-publicity-area-passes-beautiful-architecture.jpg",
    samples: [
      "pexels-amar-15242118.jpg",
      "pexels-lebele-27672512.jpg",
      "pexels-pham-huynh-tuan-vy-903011268-20381399.jpg",
    ],
  },
];

const filmSims = [
  {
    key: "grey-day-acros",
    owner: "kenji",
    name: "Grey Day Acros",
    description:
      "Contrasty black and white for wet streets and flat skies. Bright highlights, deep shadows and heavy grain.",
    notes: "The yellow filter gives skies a little separation. Underexpose by 1/3 in rain.",
    tags: ["black and white", "acros", "street", "grain"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "ACROS_YE",
      dynamicRange: 400,
      whiteBalance: "AUTO",
      wbShift: { r: 0, b: 0 },
      highlight: 1,
      shadow: 2,
      color: 0,
      sharpness: 1,
      noiseReduction: -4,
      clarity: 3,
      grainEffect: "STRONG_LARGE",
      colorChromeEffect: "OFF",
      colorChromeFxBlue: "OFF",
    },
    samples: [
      "pexels-novillolapeyra-10945799.jpg",
      "pexels-song-ning-chan-269807309-19682334.jpg",
      "pexels-tommyjepsen-216385.jpg",
      "pexels-arlindphotography-41203081.jpg",
      "pexels-aysegul-aytoren-46790226-18016686.jpg",
    ],
  },
  {
    key: "acros-portrait",
    owner: "kenji",
    name: "Acros Portrait",
    description:
      "Gentle black and white for faces. Soft highlights, open shadows and fine grain that flatters skin.",
    notes: "Window light is perfect. Keep Clarity negative or skin gets crunchy.",
    tags: ["black and white", "acros", "portrait", "soft"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "ACROS",
      dynamicRange: 200,
      whiteBalance: "AUTO",
      wbShift: { r: 0, b: 0 },
      highlight: -1,
      shadow: 1,
      color: 0,
      sharpness: 0,
      noiseReduction: -4,
      clarity: -1,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "OFF",
      colorChromeFxBlue: "OFF",
    },
    samples: [
      "pexels-connorscottmcmanus-14926988.jpg",
      "pexels-daniel-oni-2153429744-32977324.jpg",
      "pexels-david-kouakou-536418893-17641757.jpg",
    ],
  },
  {
    key: "back-alley-eterna",
    owner: "dani",
    name: "Back Alley Eterna",
    description:
      "Moody teal-and-amber colour for alleys and side streets. Low saturation, rich shadows and a cinematic cast.",
    notes:
      "Shoot at dusk or in shade. The blue shift does the teal; Color Chrome FX Blue deepens it in the sky.",
    tags: ["cinematic", "eterna", "street", "moody"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "ETERNA",
      dynamicRange: 400,
      whiteBalance: "AUTO",
      wbShift: { r: -2, b: 4 },
      highlight: 0,
      shadow: 2,
      color: 2,
      sharpness: -1,
      noiseReduction: -4,
      clarity: -2,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "STRONG",
      colorChromeFxBlue: "STRONG",
    },
    samples: [
      "pexels-introspectivedsgn-9538592.jpg",
      "pexels-j-l-770168040-19122798.jpg",
      "pexels-krislucas90-7692837.jpg",
      "pexels-markus-winkler-1430818-13782628.jpg",
      "pexels-max-w-1673439416-30187779.jpg",
      "pexels-throughnislens-33897978.jpg",
      "pexels-vzyte-foto-2158508163-36936208.jpg",
      "pexels-streetlevelphotos-11130839.jpg",
      "pexels-nathan-baldwin-2061016-5908646.jpg",
    ],
  },
  {
    key: "bosphorus-gold",
    owner: "noor",
    name: "Bosphorus Gold",
    description:
      "Golden, nostalgic colour for late sun over water and rooftops. Warm highlights with soft amber shadows.",
    notes: "Best in the hour before sunset. In midday sun, set WB shift to R+1 B-2.",
    tags: ["golden hour", "nostalgic neg", "travel", "warm"],
    compatibleSensors: ["X-Trans V"],
    settings: {
      filmSimulation: "NOSTALGIC_NEG",
      dynamicRange: 400,
      whiteBalance: "DAYLIGHT",
      wbShift: { r: 3, b: -5 },
      highlight: -1,
      shadow: -1,
      color: 2,
      sharpness: -1,
      noiseReduction: -4,
      clarity: 0,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "STRONG",
      colorChromeFxBlue: "WEAK",
    },
    samples: [
      "pexels-busranur-aydin-3800407-17398245.jpg",
      "pexels-ebuuyildiz-17734895.jpg",
      "pexels-bykle-2158462558-38459621.jpg",
      "pexels-introspectivedsgn-12654990.jpg",
    ],
  },
  {
    key: "night-market",
    owner: "noor",
    name: "Night Market",
    description:
      "Classic Neg tuned for street lights and stalls after dark. Punchy colour, held-back highlights and cool shadows.",
    notes: "Push ISO rather than dropping the shutter speed; the grain suits it. DR400 needs ISO 640 or above.",
    tags: ["night", "classic neg", "street", "food"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "CLASSIC_NEG",
      dynamicRange: 400,
      whiteBalance: "AUTO",
      wbShift: { r: -1, b: 2 },
      highlight: -2,
      shadow: 1,
      color: 3,
      sharpness: 0,
      noiseReduction: -4,
      clarity: 0,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "WEAK",
      colorChromeFxBlue: "STRONG",
    },
    samples: [
      "pexels-jeswin-38100232.jpg",
      "pexels-yukophotography-40774039.jpg",
    ],
  },
  {
    key: "street-portrait-chrome",
    owner: "mariana",
    name: "Street Portrait Chrome",
    description:
      "Warm Classic Chrome for people on the street: deep reds, firm shadows and skin with a little glow.",
    notes: "Meter for the face and let the background fall. Works well against painted walls.",
    tags: ["portrait", "classic chrome", "street", "warm"],
    compatibleSensors: ["X-Trans IV", "X-Trans V"],
    settings: {
      filmSimulation: "CLASSIC_CHROME",
      dynamicRange: 200,
      whiteBalance: "AUTO",
      wbShift: { r: 2, b: -3 },
      highlight: -1,
      shadow: 1,
      color: 1,
      sharpness: 0,
      noiseReduction: -4,
      clarity: 1,
      grainEffect: "WEAK_SMALL",
      colorChromeEffect: "STRONG",
      colorChromeFxBlue: "WEAK",
    },
    samples: [
      "pexels-wanderinglenses-18626078.jpg",
      "pexels-yi-ren-57040649-29407236.jpg",
      "pexels-alimubph-10861464.jpg",
      "pexels-barbaraaj-38717394.jpg",
      "pexels-zeynep-yilmaz-327514331-18082236.jpg",
    ],
  },
];

const lists = [
  {
    owner: "kenji",
    name: "Black and white street",
    description: "Monochrome looks for rainy days and quiet faces.",
    presets: ["concrete-paint"],
    filmSims: ["grey-day-acros", "acros-portrait"],
  },
  {
    owner: "noor",
    name: "After dark",
    description: "Recipes and presets for alleys, neon and night markets.",
    presets: ["concrete-paint"],
    filmSims: ["back-alley-eterna", "night-market"],
  },
  {
    owner: "priya",
    name: "Travel day",
    description: "From the window seat to the market: everything for a trip.",
    presets: ["window-seat", "market-colour", "city-daylight"],
    filmSims: ["bosphorus-gold"],
  },
  {
    owner: "sofia",
    name: "Street portraits",
    description: "Warm, soft looks for people out and about.",
    presets: ["soft-street-portrait"],
    filmSims: ["street-portrait-chrome", "acros-portrait"],
  },
];

const posts = {
  "market-colour": [
    ["noor", "This would be perfect for the Grand Bazaar. Do you shoot raw for these?"],
    ["priya", "Always raw for markets, the light under the canopies is all over the place."],
  ],
  "grey-day-acros": [
    ["mariana", "Those blacks! Is this straight out of camera?"],
    ["kenji", "Straight out of the X-Pro3, no edits. DR400 keeps the sky from blowing out."],
  ],
  "back-alley-eterna": [
    ["claire", "Eterna with a blue shift is such a good idea for this."],
    ["dani", "Thanks! It stops the street lights going too yellow."],
  ],
  "bosphorus-gold": [
    ["luca", "Would this work on an X-T3? I don't have Nostalgic Neg."],
    ["noor", "Not quite, but Classic Neg with the same WB shift gets close."],
  ],
  "city-daylight": [["sofia", "Love how calm the greens are. Trying this on Manchester shots."]],
  "window-seat": [
    ["ewan", "Never thought of a preset just for plane windows. Brilliant."],
    ["priya", "Half my camera roll is wing shots, so it was overdue."],
  ],
};

const likes = {
  "market-colour": ["noor", "sofia", "luca", "claire"],
  "window-seat": ["luca", "ewan", "noor"],
  "city-daylight": ["kenji", "sofia", "mariana"],
  "forest-trail": ["ewan", "priya"],
  "concrete-paint": ["kenji", "noor", "luca"],
  "soft-street-portrait": ["sofia", "mariana", "priya"],
  "grey-day-acros": ["dani", "mariana", "claire", "ewan"],
  "acros-portrait": ["claire", "noor"],
  "back-alley-eterna": ["kenji", "noor", "priya", "luca"],
  "bosphorus-gold": ["priya", "mariana", "sofia"],
  "night-market": ["dani", "priya"],
  "street-portrait-chrome": ["claire", "kenji", "noor"],
};

module.exports = { users, presets, filmSims, lists, posts, likes };
