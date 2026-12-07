process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const Discussion = require("../../../../models/Discussion");
const User = require("../../../../models/User");
const queries = require("../queries");
const { FIXTURE_PASSWORD } = require("../../../../test-support/fixtures");

// Every upload opens a thread, so the Discussions list asks the server to
// leave out the ones nobody has posted in.

let mongod;
let counter = 0;

const createUser = () => {
  counter += 1;
  return User.create({
    username: `talker${counter}`,
    email: `talker${counter}@visor.test`,
    password: FIXTURE_PASSWORD,
    emailVerified: true,
  });
};

const createThread = (creator, title, posts = []) =>
  Discussion.create({
    title,
    linkedTo: { type: "preset", refId: new mongoose.Types.ObjectId() },
    createdBy: creator._id,
    followers: [creator._id],
    posts,
  });

const titles = (result) => result.discussions.map((d) => d.title).sort();

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([Discussion.deleteMany({}), User.deleteMany({})]);
});

test("hideEmpty leaves out threads nobody has posted in", async () => {
  const author = await createUser();
  await createThread(author, "Discussion: Upload A");
  await createThread(author, "Busy thread", [
    { userId: author._id, username: author.username, content: "Hello" },
  ]);

  const hidden = await queries.getDiscussions(null, { hideEmpty: true });
  assert.deepEqual(titles(hidden), ["Busy thread"]);
  assert.equal(hidden.totalCount, 1);

  const all = await queries.getDiscussions(null, {});
  assert.equal(all.totalCount, 2);
});
