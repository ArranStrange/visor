// config/jwt exits the process when JWT_SECRET is unset, and the resolver
// module graph pulls it in at require time, so this has to be set first.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../../../models/FilmSim");
const Preset = require("../../../../../models/Preset");
const User = require("../../../../../models/User");
// Registered for the populate in addRecommendedPreset's response.
require("../../../../../models/Comment");
require("../../../../../models/Tag");
require("../../../../../models/Image");
const crud = require("../crudMutations");
const recommendations = require("../recommendationMutations");
const { FIXTURE_PASSWORD } = require("../../../../../test-support/fixtures");

let mongod;
let counter = 0;
const ctx = (user) => ({ user });

const createUser = (extra = {}) => {
  counter += 1;
  return User.create({
    username: `member${counter}`,
    email: `member${counter}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
    ...extra,
  });
};

const createFilmSim = (creator) => {
  counter += 1;
  return FilmSim.create({
    name: "Kodachrome 64",
    slug: `kodachrome-64-${counter}`,
    description: "Warm, punchy",
    creator: creator._id,
  });
};

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([FilmSim.deleteMany({}), Preset.deleteMany({}), User.deleteMany({})]);
});

test("an admin can edit anyone's film sim", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const filmSim = await createFilmSim(owner);

  const updated = await crud.updateFilmSim(
    null,
    { id: filmSim.id, input: { description: "Fixed by an admin" } },
    ctx(admin)
  );

  assert.equal(updated.description, "Fixed by an admin");
  // The creator stays the creator.
  assert.equal(updated.creator.toString(), owner.id);
});

test("other members still can't edit or delete a film sim", async () => {
  const owner = await createUser();
  const stranger = await createUser();
  const filmSim = await createFilmSim(owner);

  await assert.rejects(
    crud.updateFilmSim(null, { id: filmSim.id, input: { description: "x" } }, ctx(stranger))
  );
  await assert.rejects(crud.deleteFilmSim(null, { id: filmSim.id }, ctx(stranger)));
  assert.equal((await FilmSim.findById(filmSim._id)).description, "Warm, punchy");
});

test("an admin can delete anyone's film sim", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const filmSim = await createFilmSim(owner);

  assert.equal(await crud.deleteFilmSim(null, { id: filmSim.id }, ctx(admin)), true);
  assert.equal(await FilmSim.findById(filmSim._id), null);
});

test("an admin can manage a film sim's recommended presets", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const filmSim = await createFilmSim(owner);
  const preset = await Preset.create({ title: "Muted", slug: `muted-${counter}`, creator: owner._id });

  await recommendations.addRecommendedPreset(
    null,
    { filmSimId: filmSim.id, presetId: preset.id },
    ctx(admin)
  );
  assert.deepEqual(
    (await FilmSim.findById(filmSim._id)).recommendedPresets.map(String),
    [preset.id]
  );

  await recommendations.removeRecommendedPreset(
    null,
    { filmSimId: filmSim.id, presetId: preset.id },
    ctx(admin)
  );
  assert.deepEqual((await FilmSim.findById(filmSim._id)).recommendedPresets, []);
});
