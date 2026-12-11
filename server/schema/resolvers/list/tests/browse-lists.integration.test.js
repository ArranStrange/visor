process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../../models/FilmSim");
const Preset = require("../../../../models/Preset");
require("../../../../models/Image");
const User = require("../../../../models/User");
const UserList = require("../../../../models/UserList");
const { browseUserLists } = require("../queries");
const { FIXTURE_PASSWORD } = require("../../../../test-support/fixtures");

let mongod;
let n = 0;

const user = (username) =>
  User.create({
    username,
    email: `${username}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
  });

const presets = async (owner, count) =>
  Promise.all(
    Array.from({ length: count }, () =>
      Preset.create({
        title: `Preset ${(n += 1)}`,
        slug: `preset-${n}`,
        creator: owner._id,
      })
    )
  );

/** Lists made a day apart, then touched in the order given by `touched`. */
const list = async (owner, name, { items = [], daysAgo = 0, isPublic = true } = {}) => {
  const doc = await UserList.create({
    name,
    owner: owner._id,
    isPublic,
    presets: items.map((p) => p._id),
  });
  const at = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  await UserList.collection.updateOne(
    { _id: doc._id },
    { $set: { createdAt: at, updatedAt: at } }
  );
  return doc;
};

const names = (page) => page.lists.map((l) => l.name);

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
    [Preset, FilmSim, UserList, User].map((m) => m.deleteMany({}))
  );
});

test("lists sort by last update, newest first, or most items", async () => {
  const noor = await user("noor");
  const items = await presets(noor, 6);
  const old = await list(noor, "Old but full", { items: items.slice(0, 5), daysAgo: 10 });
  await list(noor, "New and small", { items: items.slice(0, 1), daysAgo: 1 });
  await list(noor, "Middle", { items: items.slice(0, 3), daysAgo: 5 });
  // The old list was edited most recently.
  await UserList.collection.updateOne({ _id: old._id }, { $set: { updatedAt: new Date() } });

  assert.deepEqual(names(await browseUserLists(null, {})), [
    "Old but full",
    "New and small",
    "Middle",
  ]);
  assert.deepEqual(names(await browseUserLists(null, { sort: "NEWEST" })), [
    "New and small",
    "Middle",
    "Old but full",
  ]);
  assert.deepEqual(names(await browseUserLists(null, { sort: "MOST_ITEMS" })), [
    "Old but full",
    "Middle",
    "New and small",
  ]);
});

test("most items pages through in rank order and keeps private lists out", async () => {
  const noor = await user("noor");
  const items = await presets(noor, 4);
  for (let i = 1; i <= 4; i += 1) {
    await list(noor, `${i} items`, { items: items.slice(0, i), daysAgo: i });
  }
  await list(noor, "Secret", { items, isPublic: false });

  const first = await browseUserLists(null, { sort: "MOST_ITEMS", limit: 2 });
  const second = await browseUserLists(null, { sort: "MOST_ITEMS", limit: 2, page: 2 });
  assert.deepEqual(names(first), ["4 items", "3 items"]);
  assert.deepEqual(names(second), ["2 items", "1 items"]);
  assert.equal(first.totalCount, 4);
  assert.equal(first.hasNextPage, true);
  assert.equal(second.hasNextPage, false);
  assert.equal(first.lists[0].presets.length, 4, "the lists come back populated");
});

test("ownerId shows only that member's public lists", async () => {
  const noor = await user("noor");
  const kenji = await user("kenji");
  await list(noor, "After dark");
  await list(noor, "Drafts", { isPublic: false });
  await list(kenji, "Black and white street");

  assert.deepEqual(names(await browseUserLists(null, { ownerId: String(noor._id) })), [
    "After dark",
  ]);
  const nobody = await browseUserLists(null, { ownerId: "not-an-id" });
  assert.deepEqual(nobody.lists, []);
  assert.equal(nobody.totalCount, 0);
});

test("film sims on a list carry what the camera check needs", async () => {
  const noor = await user("noor");
  const sim = await FilmSim.create({
    name: "Night Market",
    slug: "night-market",
    description: "Neon",
    creator: noor._id,
    compatibleSensors: ["X-Trans IV"],
    settings: { filmSimulation: "CLASSIC_NEG" },
  });
  await UserList.create({
    name: "After dark",
    owner: noor._id,
    isPublic: true,
    filmSims: [sim._id],
  });

  const [found] = (await browseUserLists(null, {})).lists;
  assert.deepEqual(found.filmSims[0].compatibleSensors, ["X-Trans IV"]);
  assert.equal(found.filmSims[0].settings.filmSimulation, "CLASSIC_NEG");
});
