process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../models/FilmSim");
const Preset = require("../../../models/Preset");
const Image = require("../../../models/Image");
const Discussion = require("../../../models/Discussion");
const Notification = require("../../../models/Notification");
require("../../../models/Tag");
require("../../../models/Comment");
const User = require("../../../models/User");
const filmSimQueries = require("../filmSim/queries");
const filmSimMutations = require("../filmSim/mutations");
const filmSimTypes = require("../filmSim/types");
const presetQueries = require("../preset/queries");
const presetMutations = require("../preset/mutations");
const userTypes = require("../user/types");
const { nudgeAboutDrafts } = require("../../../utils/draftNudge");
const { FIXTURE_PASSWORD } = require("../../../test-support/fixtures");

let mongod;
let author;
let stranger;
let n = 0;

const user = (username, extra = {}) =>
  User.create({
    username,
    email: `${username}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
    ...extra,
  });
const ctx = (viewer) => ({ user: viewer });
const DAY = 24 * 60 * 60 * 1000;

const upload = (name, isPublic) =>
  filmSimMutations.uploadFilmSim(
    {},
    { name, description: name, tags: [], settings: { filmSimulation: "ACROS" }, isPublic },
    ctx(author)
  );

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
    [FilmSim, Preset, Image, Discussion, Notification, User].map((m) => m.deleteMany({}))
  );
  author = await user("author");
  stranger = await user("stranger");
});

test("a draft published later lands at the top of Newest", async () => {
  const draft = await upload(`Late ${(n += 1)}`, false);
  assert.equal(draft.publishedAt, null);
  await upload(`Early ${(n += 1)}`, true);

  await filmSimMutations.updateFilmSim({}, { id: String(draft._id), input: { isPublic: true } }, ctx(author));
  const page = await filmSimQueries.listFilmSims({}, { sort: "NEWEST", limit: 10 }, ctx(null));
  assert.match(page.filmSims[0].name, /^Late/);

  // Unpublishing and republishing doesn't bump it again.
  const first = (await FilmSim.findById(draft._id)).publishedAt;
  await filmSimMutations.updateFilmSim({}, { id: String(draft._id), input: { isPublic: false } }, ctx(author));
  await filmSimMutations.updateFilmSim({}, { id: String(draft._id), input: { isPublic: true } }, ctx(author));
  assert.equal((await FilmSim.findById(draft._id)).publishedAt.getTime(), first.getTime());
});

test("uploads go on their creator's profile, and deletes come off", async () => {
  const sim = await upload(`Mine ${(n += 1)}`, true);
  assert.deepEqual((await User.findById(author._id)).uploadedFilmSims.map(String), [String(sim._id)]);
  await filmSimMutations.deleteFilmSim({}, { id: String(sim._id) }, ctx(author));
  assert.deepEqual((await User.findById(author._id)).uploadedFilmSims, []);
});

test("a draft preset is hidden from others and gets its thread when published", async () => {
  const draft = await presetMutations.uploadPreset(
    {},
    { title: "Quiet Draft", settings: {}, tags: [], isPublic: false },
    ctx(author)
  );
  assert.equal(await Discussion.countDocuments({}), 0);

  await assert.rejects(presetQueries.getPreset({}, { slug: draft.slug }, ctx(stranger)), /not found/);
  assert.equal((await presetQueries.getPreset({}, { slug: draft.slug }, ctx(author))).title, "Quiet Draft");
  assert.equal(await presetQueries.getPresetById({}, { id: String(draft._id) }, ctx(stranger)), null);

  const shown = async (viewer) =>
    (await userTypes.presets({ _id: author._id }, {}, ctx(viewer))).map((p) => p.title);
  assert.deepEqual(await shown(stranger), []);
  assert.deepEqual(await shown(author), ["Quiet Draft"]);

  await presetMutations.updatePreset({}, { id: String(draft._id), input: { isPublic: true } }, ctx(author));
  assert.equal(await Discussion.countDocuments({ "linkedTo.refId": draft._id }), 1);
  assert.ok((await Preset.findById(draft._id)).publishedAt);
});

test("a preview link opens one draft until it's turned off", async () => {
  const draft = await upload(`Preview ${(n += 1)}`, false);
  const id = String(draft._id);
  const get = (viewer, preview) =>
    filmSimQueries.getFilmSim({}, { slug: draft.slug, preview }, ctx(viewer));

  await assert.rejects(
    filmSimMutations.setFilmSimPreviewLink({}, { id, enabled: true }, ctx(stranger)),
    /Not authorized/
  );
  const shared = await filmSimMutations.setFilmSimPreviewLink({}, { id, enabled: true }, ctx(author));
  const token = shared.previewToken;
  assert.ok(token && token.length >= 20);

  assert.equal((await get(stranger, token)).name, draft.name);
  assert.equal((await get(null, token)).name, draft.name);
  await assert.rejects(get(stranger, "wrong-token-wrong-token"), /not found/);

  // Only the creator is ever sent the token.
  assert.equal(filmSimTypes.previewToken(shared, {}, ctx(stranger)), null);
  assert.equal(filmSimTypes.previewToken(shared, {}, ctx(author)), token);

  await filmSimMutations.setFilmSimPreviewLink({}, { id, enabled: false }, ctx(author));
  await assert.rejects(get(stranger, token), /not found/);
});

test("drafts waiting a week for a photo get one weekly reminder", async () => {
  const draft = await upload(`Waiting ${(n += 1)}`, false);
  assert.equal(await nudgeAboutDrafts(author._id), null, "too new to mention");

  await FilmSim.collection.updateOne({ _id: draft._id }, { $set: { createdAt: new Date(Date.now() - 8 * DAY) } });
  const nudge = await nudgeAboutDrafts(author._id);
  assert.equal(nudge.type, "DRAFTS");
  assert.equal(nudge.title, "A draft is waiting for a photo");
  assert.equal(nudge.link, `/profile/${author._id}?drafts=1`);

  assert.equal(await nudgeAboutDrafts(author._id), null, "not again this week");

  await Notification.deleteMany({});
  await User.updateOne({ _id: author._id }, { $set: { "notificationSettings.drafts": false } });
  assert.equal(await nudgeAboutDrafts(author._id), null, "turned off");
});
