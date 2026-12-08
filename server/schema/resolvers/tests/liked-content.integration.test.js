// config/jwt exits the process when JWT_SECRET is unset, and the resolver
// module graph pulls it in at require time — so this has to be set first.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { ApolloServer } = require("apollo-server-express");

const { typeDefs, resolvers } = require("../../index");
const User = require("../../../models/User");
const Preset = require("../../../models/Preset");
const FilmSim = require("../../../models/FilmSim");
const { addLike } = require("../../../utils/likes");

// A preset or film sim with a like used to break its whole page: getPreset
// returned `likes` as raw ObjectIds, and the User type's `id` read
// ObjectId#id (a Buffer), so GraphQL failed with "ID cannot represent
// value". These go through the real schema to catch that.

let mongod;
let server;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  server = new ApolloServer({ typeDefs, resolvers });
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Preset.deleteMany({}), FilmSim.deleteMany({})]);
});

// GraphQL results are null-prototype objects; compare plain copies.
const plain = (v) => JSON.parse(JSON.stringify(v));

const makeUser = (username) =>
  User.create({ username, email: `${username}@example.com`, password: "x".repeat(12) });

test("a liked preset loads, with its likers", async () => {
  const owner = await makeUser("owner");
  const fan = await makeUser("fan");
  const preset = await Preset.create({ title: "Liked", slug: "liked", creator: owner._id });
  await addLike(Preset, preset._id, fan, "Preset");

  const res = await server.executeOperation({
    query: `{ getPreset(slug: "liked") { title likeCount likes { id username } } }`,
  });

  assert.equal(res.errors, undefined);
  assert.equal(res.data.getPreset.likeCount, 1);
  assert.deepEqual(plain(res.data.getPreset.likes), [{ id: String(fan._id), username: "fan" }]);
});

test("a liked film sim loads, with its likers", async () => {
  const owner = await makeUser("owner");
  const fan = await makeUser("fan");
  const sim = await FilmSim.create({
    name: "Liked Sim",
    slug: "liked-sim",
    description: "x",
    creator: owner._id,
  });
  await addLike(FilmSim, sim._id, fan, "Film sim");

  const res = await server.executeOperation({
    query: `{ getFilmSim(slug: "liked-sim") { name likes { id username } } }`,
  });

  assert.equal(res.errors, undefined);
  assert.deepEqual(plain(res.data.getFilmSim.likes), [{ id: String(fan._id), username: "fan" }]);
});

test("a deleted account drops out of the likers", async () => {
  const owner = await makeUser("owner");
  const fan = await makeUser("fan");
  const gone = await makeUser("gone");
  const preset = await Preset.create({ title: "Liked", slug: "liked", creator: owner._id });
  await addLike(Preset, preset._id, fan, "Preset");
  await addLike(Preset, preset._id, gone, "Preset");
  await User.updateOne({ _id: gone._id }, { deletedAt: new Date() });

  const res = await server.executeOperation({
    query: `{ getPreset(slug: "liked") { likes { username } } }`,
  });

  assert.equal(res.errors, undefined);
  assert.deepEqual(plain(res.data.getPreset.likes), [{ username: "fan" }]);
});
