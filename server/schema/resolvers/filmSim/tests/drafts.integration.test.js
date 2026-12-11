process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../../models/FilmSim");
const User = require("../../../../models/User");
const UserList = require("../../../../models/UserList");
const Loadout = require("../../../../models/Loadout");
const Discussion = require("../../../../models/Discussion");
require("../../../../models/Image");
require("../../../../models/Tag");
const filmSimQueries = require("../queries");
const filmSimMutations = require("../mutations");
const listQueries = require("../../list/queries");
const listMutations = require("../../list/mutations");
const loadoutMutations = require("../../loadout/mutations");
const { FIXTURE_PASSWORD } = require("../../../../test-support/fixtures");

// Film sim drafts: hidden from everyone but the creator and admins, still
// packable into the creator's wallet, and never public without a picture.

let mongod;
let owner;
let stranger;
let admin;
let counter = 0;

const ctx = (user) => ({ user });

const SETTINGS = {
  filmSimulation: "CLASSIC CHROME",
  whiteBalance: "auto",
  wbShift: { r: 0, b: 0 },
  color: 0,
  sharpness: 0,
  highlight: 0,
  shadow: 0,
  noiseReduction: 0,
  grainEffect: "OFF",
  clarity: 0,
  colorChromeEffect: "OFF",
  colorChromeFxBlue: "OFF",
};

const IMAGE = { url: "https://img.test/sample.jpg", publicId: "sample" };

const createUser = (extra = {}) => {
  counter += 1;
  return User.create({
    username: `drafter${counter}`,
    email: `drafter${counter}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
    ...extra,
  });
};

const upload = (user, args = {}) => {
  counter += 1;
  return filmSimMutations.uploadFilmSim(
    null,
    {
      name: `Recipe ${counter}`,
      description: "test recipe",
      settings: SETTINGS,
      tags: [],
      ...args,
    },
    ctx(user)
  );
};

const listNames = async (user, args = {}) => {
  const result = await filmSimQueries.listFilmSims(null, args, ctx(user));
  return result.filmSims.map((f) => f.name);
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
  await Promise.all([
    FilmSim.deleteMany({}),
    User.deleteMany({}),
    UserList.deleteMany({}),
    Loadout.deleteMany({}),
    Discussion.deleteMany({}),
  ]);
  owner = await createUser();
  stranger = await createUser();
  admin = await createUser({ isAdmin: true });
});

test("an upload without pictures is saved as a draft", async () => {
  const filmSim = await upload(owner);
  assert.equal(filmSim.isPublic, false);
});

test("an upload with pictures is public unless saved as a draft", async () => {
  const pub = await upload(owner, { sampleImages: [IMAGE] });
  const draft = await upload(owner, { sampleImages: [IMAGE], draft: true });
  assert.equal(pub.isPublic, true);
  assert.equal(draft.isPublic, false);
});

test("drafts never appear in browse, even for their creator or an admin", async () => {
  const pub = await upload(owner, { sampleImages: [IMAGE] });
  await upload(owner);

  for (const viewer of [null, stranger, owner, admin]) {
    assert.deepEqual(await listNames(viewer), [pub.name]);
  }
});

test("film sims that predate drafts stay visible", async () => {
  const legacy = await FilmSim.collection.insertOne({
    name: "Legacy",
    slug: "legacy",
    description: "old",
    creator: owner._id,
    createdAt: new Date(),
  });
  assert.ok(legacy.insertedId);
  assert.deepEqual(await listNames(null), ["Legacy"]);
});

test("a draft opens only for its creator and admins", async () => {
  const draft = await upload(owner);

  await assert.rejects(
    filmSimQueries.getFilmSim(null, { slug: draft.slug }, ctx(null)),
    /not found/
  );
  await assert.rejects(
    filmSimQueries.getFilmSim(null, { slug: draft.slug }, ctx(stranger)),
    /not found/
  );
  assert.equal(
    (await filmSimQueries.getFilmSim(null, { slug: draft.slug }, ctx(owner))).name,
    draft.name
  );
  assert.equal(
    (await filmSimQueries.getFilmSim(null, { slug: draft.slug }, ctx(admin))).name,
    draft.name
  );
});

test("myFilmSimDrafts returns only the caller's drafts", async () => {
  const mine = await upload(owner);
  await upload(owner, { sampleImages: [IMAGE] });
  await upload(stranger);

  const drafts = await filmSimQueries.myFilmSimDrafts(null, {}, ctx(owner));
  assert.deepEqual(drafts.map((f) => f.name), [mine.name]);
});

test("the creator can pack their own draft into a loadout", async () => {
  const draft = await upload(owner);
  const loadout = await loadoutMutations.createLoadout(
    null,
    { input: { name: "Daily", camera: "X-T5" } },
    ctx(owner)
  );

  const filled = await loadoutMutations.setLoadoutSlots(
    null,
    { id: loadout.id, slots: [{ index: 0, filmSimId: draft._id.toString() }] },
    ctx(owner)
  );
  assert.equal(filled.slots.find((s) => s.index === 0).filmSimName, draft.name);
});

test("a draft can be added to the creator's list but not to someone else's", async () => {
  const draft = await upload(owner);
  const mine = await UserList.create({ name: "Mine", owner: owner._id });
  const theirs = await UserList.create({ name: "Theirs", owner: stranger._id });

  await listMutations.addToUserList(
    null,
    { listId: mine._id.toString(), filmSimIds: [draft._id.toString()] },
    ctx(owner)
  );
  await assert.rejects(
    listMutations.addToUserList(
      null,
      { listId: theirs._id.toString(), filmSimIds: [draft._id.toString()] },
      ctx(stranger)
    ),
    /not found/
  );
});

test("a draft in a list shows to its creator only", async () => {
  const draft = await upload(owner);
  const list = await UserList.create({
    name: "Packing",
    owner: owner._id,
    isPublic: true,
    filmSims: [draft._id],
  });

  const asOwner = await listQueries.getUserList(null, { id: list._id.toString() }, ctx(owner));
  const asStranger = await listQueries.getUserList(null, { id: list._id.toString() }, ctx(stranger));
  assert.equal(asOwner.filmSims.length, 1);
  assert.equal(asStranger.filmSims.length, 0);
});

test("publishing needs a picture", async () => {
  const draft = await upload(owner);
  await assert.rejects(
    filmSimMutations.publishFilmSim(null, { id: draft._id.toString() }, ctx(owner)),
    /sample image/
  );
  await assert.rejects(
    filmSimMutations.publishFilmSim(null, { id: draft._id.toString() }, ctx(admin)),
    /sample image/
  );
});

test("publishing a draft makes it public and opens its discussion once", async () => {
  const draft = await upload(owner, { sampleImages: [IMAGE], draft: true });
  assert.equal(await Discussion.countDocuments(), 0);

  const published = await filmSimMutations.publishFilmSim(
    null,
    { id: draft._id.toString() },
    ctx(owner)
  );
  assert.equal(published.isPublic, true);
  assert.deepEqual(await listNames(null), [draft.name]);
  assert.equal(await Discussion.countDocuments(), 1);

  await filmSimMutations.unpublishFilmSim(null, { id: draft._id.toString() }, ctx(owner));
  await filmSimMutations.publishFilmSim(null, { id: draft._id.toString() }, ctx(owner));
  assert.equal(await Discussion.countDocuments(), 1);
});

test("an admin can publish and unpublish anyone's film sim", async () => {
  const pub = await upload(owner, { sampleImages: [IMAGE] });

  const hidden = await filmSimMutations.unpublishFilmSim(
    null,
    { id: pub._id.toString() },
    ctx(admin)
  );
  assert.equal(hidden.isPublic, false);
  assert.deepEqual(await listNames(null), []);

  const shown = await filmSimMutations.publishFilmSim(
    null,
    { id: pub._id.toString() },
    ctx(admin)
  );
  assert.equal(shown.isPublic, true);
});

test("other users can't publish or unpublish", async () => {
  const pub = await upload(owner, { sampleImages: [IMAGE] });
  const draft = await upload(owner, { sampleImages: [IMAGE], draft: true });

  await assert.rejects(
    filmSimMutations.unpublishFilmSim(null, { id: pub._id.toString() }, ctx(stranger)),
    /permission/
  );
  // Someone else's draft is invisible, so it reads as not found.
  await assert.rejects(
    filmSimMutations.publishFilmSim(null, { id: draft._id.toString() }, ctx(stranger)),
    /not found/
  );
});
