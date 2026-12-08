// config/jwt exits the process when JWT_SECRET is unset, and the resolver
// module graph pulls it in at require time — so this has to be set first.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const Tag = require("../../../../models/Tag");
const { createTagDocuments } = require("../services/presetUpload");
const { createFilmSimTags } = require("../../filmSim/services/filmSimUpload");

// Uploads upsert tags with findOneAndUpdate, which skips the model's
// validators. These check the stored tags still pass them: film sims once
// wrote "filmsim" (not an allowed category) and presets wrote none.

let mongod;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Tag.deleteMany({});
});

test("a preset upload creates valid preset tags", async () => {
  await createTagDocuments(["Moody"]);
  const tag = await Tag.findOne({ name: "moody" });
  assert.equal(tag.category, "preset");
  assert.equal(tag.displayName, "Moody");
  assert.equal(tag.validateSync(), undefined);
});

test("a film sim upload creates valid film tags", async () => {
  await createFilmSimTags(["Street"]);
  const tag = await Tag.findOne({ name: "street" });
  assert.equal(tag.category, "film");
  assert.equal(tag.validateSync(), undefined);
});

test("reusing a tag keeps its category and the same document", async () => {
  const [first] = await createTagDocuments(["Warm"]);
  const [second] = await createFilmSimTags(["warm"]);
  assert.equal(String(first), String(second));
  const tag = await Tag.findById(first);
  assert.equal(tag.category, "preset");
  assert.equal(await Tag.countDocuments({ name: "warm" }), 1);
});
