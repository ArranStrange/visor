const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");

const {
  PUBLIC_FILM_SIM_CLAUSE,
  canViewFilmSim,
  visibleFilmSimClause,
  initialIsPublic,
  assertCanSetPublished,
} = require("../visibility");

const id = () => new mongoose.Types.ObjectId();
const owner = { _id: id() };
const stranger = { _id: id() };
const admin = { _id: id(), isAdmin: true };
const image = { url: "https://img.test/a.jpg" };

const draft = (extra = {}) => ({ creator: owner._id, isPublic: false, sampleImages: [], ...extra });
const published = (extra = {}) => ({ creator: owner._id, isPublic: true, sampleImages: [id()], ...extra });

test("an upload with no images always starts as a draft", () => {
  assert.equal(initialIsPublic({ sampleImages: [] }), false);
  assert.equal(initialIsPublic({ sampleImages: undefined }), false);
  assert.equal(initialIsPublic({ draft: false, sampleImages: null }), false);
});

test("an upload with images is public unless a draft was asked for", () => {
  assert.equal(initialIsPublic({ sampleImages: [image] }), true);
  assert.equal(initialIsPublic({ draft: true, sampleImages: [image] }), false);
});

test("published film sims are visible to everyone, signed in or not", () => {
  assert.equal(canViewFilmSim(null, published()), true);
  assert.equal(canViewFilmSim(stranger, published()), true);
});

test("film sims that predate drafts (no isPublic field) count as published", () => {
  const legacy = { creator: owner._id, sampleImages: [] };
  assert.equal(canViewFilmSim(null, legacy), true);
});

test("drafts are visible only to the creator and admins", () => {
  assert.equal(canViewFilmSim(null, draft()), false);
  assert.equal(canViewFilmSim(stranger, draft()), false);
  assert.equal(canViewFilmSim(owner, draft()), true);
  assert.equal(canViewFilmSim(admin, draft()), true);
});

test("creator matching works when creator is populated", () => {
  assert.equal(canViewFilmSim(owner, draft({ creator: { _id: owner._id } })), true);
});

test("visibleFilmSimClause scopes by caller", () => {
  assert.deepEqual(visibleFilmSimClause(null), PUBLIC_FILM_SIM_CLAUSE);
  assert.deepEqual(visibleFilmSimClause(admin), {});
  assert.deepEqual(visibleFilmSimClause(owner), {
    $or: [{ isPublic: { $ne: false } }, { creator: owner._id }],
  });
});

test("the creator can publish a draft that has images", () => {
  assert.doesNotThrow(() => assertCanSetPublished(owner, draft({ sampleImages: [id()] }), true));
});

test("nobody can publish a film sim without images, admins included", () => {
  assert.throws(() => assertCanSetPublished(owner, draft(), true), /sample image/);
  assert.throws(() => assertCanSetPublished(admin, draft(), true), /sample image/);
});

test("an admin can publish or unpublish anyone's film sim", () => {
  assert.doesNotThrow(() => assertCanSetPublished(admin, draft({ sampleImages: [id()] }), true));
  assert.doesNotThrow(() => assertCanSetPublished(admin, published(), false));
});

test("the creator can unpublish, even with no images", () => {
  assert.doesNotThrow(() => assertCanSetPublished(owner, published({ sampleImages: [] }), false));
});

test("other users can't publish or unpublish", () => {
  assert.throws(() => assertCanSetPublished(stranger, published(), false), /permission/);
  assert.throws(() => assertCanSetPublished(stranger, draft({ sampleImages: [id()] }), true), /permission/);
  assert.throws(() => assertCanSetPublished(null, published(), false), /permission/);
});
