process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../../models/FilmSim");
require("../../../../models/Image");
require("../../../../models/Tag");
require("../../../../models/Comment");
require("../../../../models/Preset");
const User = require("../../../../models/User");
const UserList = require("../../../../models/UserList");
const filmSimQueries = require("../queries");
const listQueries = require("../../list/queries");
const userTypes = require("../../user/types");
const { FIXTURE_PASSWORD } = require("../../../../test-support/fixtures");

let mongod;
let author;
let stranger;
let draft;
let published;

const user = (username, extra = {}) =>
  User.create({
    username,
    email: `${username}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
    ...extra,
  });

const filmSim = (name, isPublic) =>
  FilmSim.create({
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    description: name,
    creator: author._id,
    ...(isPublic === undefined ? {} : { isPublic }),
  });

const ctx = (viewer) => ({ user: viewer });
const listNames = async (viewer) =>
  (
    await filmSimQueries.listFilmSims({}, { limit: 50 }, ctx(viewer))
  ).filmSims.map((f) => f.name);

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([FilmSim, UserList, User].map((m) => m.deleteMany({})));
  author = await user("author");
  stranger = await user("stranger");
  draft = await filmSim("Draft Recipe", false);
  // No isPublic at all, like every recipe written before drafts existed.
  published = await filmSim("Old Recipe");
  await User.updateOne(
    { _id: author._id },
    { $set: { uploadedFilmSims: [draft._id, published._id] } }
  );
});

test("drafts never appear in the public film sim grid", async () => {
  assert.deepEqual(await listNames(null), ["Old Recipe"]);
  assert.deepEqual(await listNames(author), ["Old Recipe"]);
});

test("a draft's page is only there for its creator and admins", async () => {
  const get = (viewer) =>
    filmSimQueries.getFilmSim({}, { slug: "draft-recipe" }, ctx(viewer));

  await assert.rejects(get(null), /not found/);
  await assert.rejects(get(stranger), /not found/);
  assert.equal((await get(author)).name, "Draft Recipe");

  const admin = await user("admin", { isAdmin: true });
  assert.equal((await get(admin)).name, "Draft Recipe");
});

test("lists drop someone else's drafts but keep the owner's", async () => {
  const list = await UserList.create({
    name: "X100F",
    owner: author._id,
    isPublic: true,
    filmSims: [draft._id, published._id],
  });

  const seen = async (viewer) =>
    (
      await listQueries.getUserList({}, { id: String(list._id) }, ctx(viewer))
    ).filmSims.map((f) => f.name);

  assert.deepEqual(await seen(stranger), ["Old Recipe"]);
  assert.deepEqual(await seen(author), ["Draft Recipe", "Old Recipe"]);

  const own = await listQueries.getUserLists(
    {},
    { userId: String(author._id) },
    ctx(author)
  );
  assert.equal(own[0].filmSims.length, 2);

  const browsed = await listQueries.browseUserLists(
    {},
    { search: "" },
    ctx(stranger)
  );
  assert.deepEqual(
    browsed.lists[0].filmSims.map((f) => f.name),
    ["Old Recipe"]
  );
});

test("a profile shows drafts to their creator only", async () => {
  const shown = async (viewer) =>
    (await userTypes.filmSims({ _id: author._id }, {}, ctx(viewer))).map(
      (f) => f.name
    );

  assert.deepEqual(await shown(stranger), ["Old Recipe"]);
  assert.deepEqual(await shown(null), ["Old Recipe"]);
  assert.deepEqual(await shown(author), ["Draft Recipe", "Old Recipe"]);
});
