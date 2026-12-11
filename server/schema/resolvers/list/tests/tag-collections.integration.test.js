process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../../models/FilmSim");
const Preset = require("../../../../models/Preset");
const Tag = require("../../../../models/Tag");
const Image = require("../../../../models/Image");
const User = require("../../../../models/User");
const { tagCollections } = require("../queries");
const { FIXTURE_PASSWORD } = require("../../../../test-support/fixtures");

let mongod;
let n = 0;
let creator;

const tag = (name, category = "preset") =>
  Tag.create({ name, displayName: name[0].toUpperCase() + name.slice(1), category });

const preset = (tags, popularityScore = 0) =>
  Preset.create({
    title: `Preset ${(n += 1)}`,
    slug: `preset-${n}`,
    creator: creator._id,
    tags: tags.map((t) => t._id),
    popularityScore,
  });

const filmSim = (tags) =>
  FilmSim.create({
    name: `Sim ${(n += 1)}`,
    slug: `sim-${n}`,
    description: "A look",
    creator: creator._id,
    tags: tags.map((t) => t._id),
  });

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all(
    [Preset, FilmSim, Tag, Image, User].map((m) => m.deleteMany({}))
  );
  creator = await User.create({
    username: "maker",
    email: "maker@visor.test",
    password: FIXTURE_PASSWORD,
    emailVerified: true,
  });
});

test("collections come from the tags with the most presets and film sims", async () => {
  const street = await tag("street");
  const portrait = await tag("portrait");
  const rare = await tag("rare");
  await Promise.all([
    preset([street]),
    preset([street, portrait]),
    filmSim([street]),
    filmSim([street]),
    preset([portrait]),
    filmSim([portrait]),
    preset([rare]),
  ]);

  const collections = await tagCollections(null, {});
  assert.deepEqual(
    collections.map((c) => [c.tag.name, c.itemCount]),
    [
      ["street", 4],
      ["portrait", 3],
    ],
    "tags on fewer than three items are left out"
  );
  const streetSet = collections[0];
  assert.equal(streetSet.presets.length, 2);
  assert.equal(streetSet.filmSims.length, 2);
  assert.equal(streetSet.id, `tag-${street._id}`);
});

test("camera tags never become a collection", async () => {
  const xt3 = await tag("x-t3", "camera");
  await Promise.all([preset([xt3]), preset([xt3]), filmSim([xt3])]);
  assert.deepEqual(await tagCollections(null, {}), []);
});

test("each collection holds the most popular items, with their photos", async () => {
  const warm = await tag("warm");
  const quiet = await preset([warm], 1);
  const loved = await preset([warm], 50);
  const after = await Image.create({
    url: "https://res.cloudinary.com/x/after.jpg",
    publicId: "x/after",
    uploader: creator._id,
    associatedWith: { kind: "Preset", item: loved._id },
  });
  await Preset.updateOne({ _id: loved._id }, { afterImage: after._id });
  await filmSim([warm]);
  for (let i = 0; i < 9; i += 1) await preset([warm], 10);

  const [warmSet] = await tagCollections(null, { limit: 1 });
  assert.equal(warmSet.itemCount, 12);
  assert.equal(warmSet.presets.length, 8, "at most eight of each kind");
  assert.equal(String(warmSet.presets[0]._id), String(loved._id));
  assert.equal(warmSet.presets[0].afterImage.url, after.url);
  assert.ok(!warmSet.presets.some((p) => String(p._id) === String(quiet._id)));
});

test("limit is kept within 1 to 12", async () => {
  const tags = await Promise.all(
    Array.from({ length: 14 }, (_, i) => tag(`look${i}`))
  );
  for (const t of tags) await Promise.all([preset([t]), preset([t]), filmSim([t])]);
  assert.equal((await tagCollections(null, { limit: 100 })).length, 12);
  assert.equal((await tagCollections(null, { limit: 0 })).length, 6);
  assert.equal((await tagCollections(null, { limit: 2 })).length, 2);
});
