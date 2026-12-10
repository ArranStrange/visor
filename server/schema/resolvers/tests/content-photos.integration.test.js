// config/jwt exits the process when JWT_SECRET is unset, and the resolver
// module graph pulls it in at require time — so this has to be set first.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";
// Never reach Cloudinary from tests: without credentials destroyImage is a no-op.
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;

const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const FilmSim = require("../../../models/FilmSim");
const Preset = require("../../../models/Preset");
const Image = require("../../../models/Image");
const User = require("../../../models/User");
const { Mutation } = require("../contentPhotos");
const presetTypes = require("../preset/types");
const { FIXTURE_PASSWORD } = require("../../../test-support/fixtures");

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

const createImage = (uploader, kind, item, extra = {}) => {
  counter += 1;
  return Image.create({
    url: `https://res.cloudinary.com/test/image/upload/photo-${counter}.jpg`,
    publicId: `photo-${counter}`,
    uploader: uploader._id,
    associatedWith: { kind, item },
    ...extra,
  });
};

const createFilmSimWithPhotos = async (creator, count) => {
  counter += 1;
  const filmSim = await FilmSim.create({
    name: "Kodachrome 64",
    slug: `kodachrome-64-${counter}`,
    description: "Warm, punchy",
    creator: creator._id,
  });
  const images = [];
  for (let i = 0; i < count; i += 1) {
    images.push(await createImage(creator, "FilmSim", filmSim._id));
  }
  filmSim.sampleImages = images.map((img) => img._id);
  await filmSim.save();
  return { filmSim, images };
};

const createPresetWithPhotos = async (creator, sampleCount) => {
  counter += 1;
  const preset = await Preset.create({
    title: "Muted Greens",
    slug: `muted-greens-${counter}`,
    creator: creator._id,
  });
  const before = await createImage(creator, "Preset", preset._id, { isBeforeImage: true });
  const afterImg = await createImage(creator, "Preset", preset._id, { isAfterImage: true });
  const samples = [];
  for (let i = 0; i < sampleCount; i += 1) {
    samples.push(await createImage(creator, "Preset", preset._id));
  }
  preset.beforeImage = before._id;
  preset.afterImage = afterImg._id;
  preset.sampleImages = samples.map((img) => img._id);
  await preset.save();
  return { preset, before, after: afterImg, samples };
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
    Preset.deleteMany({}),
    Image.deleteMany({}),
    User.deleteMany({}),
  ]);
});

const ids = (doc) => doc.sampleImages.map(String);

// --- Film sims -----------------------------------------------------------

test("setFilmSimMainPhoto moves the photo to the front and keeps the rest in order", async () => {
  const owner = await createUser();
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 3);

  const ok = await Mutation.setFilmSimMainPhoto(
    null,
    { filmSimId: filmSim.id, imageId: images[2].id },
    ctx(owner)
  );

  assert.equal(ok, true);
  const saved = await FilmSim.findById(filmSim._id);
  assert.deepEqual(ids(saved), [images[2].id, images[0].id, images[1].id]);
});

test("setFilmSimMainPhoto refuses other members", async () => {
  const owner = await createUser();
  const stranger = await createUser();
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 2);
  const args = { filmSimId: filmSim.id, imageId: images[1].id };

  await assert.rejects(Mutation.setFilmSimMainPhoto(null, args, ctx(stranger)), /Only the creator/);
  await assert.rejects(Mutation.setFilmSimMainPhoto(null, args, ctx(null)), /logged in/);

  const saved = await FilmSim.findById(filmSim._id);
  assert.deepEqual(ids(saved), images.map((img) => img.id));
});

test("admins can set the main photo on anyone's film sim", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 2);

  const ok = await Mutation.setFilmSimMainPhoto(
    null,
    { filmSimId: filmSim.id, imageId: images[1].id },
    ctx(admin)
  );

  assert.equal(ok, true);
  const saved = await FilmSim.findById(filmSim._id);
  assert.deepEqual(ids(saved), [images[1].id, images[0].id]);
});

test("setFilmSimMainPhoto rejects a photo from another film sim", async () => {
  const owner = await createUser();
  const { filmSim } = await createFilmSimWithPhotos(owner, 2);
  const { images: other } = await createFilmSimWithPhotos(owner, 1);

  await assert.rejects(
    Mutation.setFilmSimMainPhoto(null, { filmSimId: filmSim.id, imageId: other[0].id }, ctx(owner)),
    /not on this film simulation/
  );
});

test("deleteFilmSimPhoto removes the photo and its Image document", async () => {
  const owner = await createUser();
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 2);

  await Mutation.deleteFilmSimPhoto(null, { filmSimId: filmSim.id, imageId: images[0].id }, ctx(owner));

  const saved = await FilmSim.findById(filmSim._id);
  assert.deepEqual(ids(saved), [images[1].id]);
  assert.equal(await Image.findById(images[0]._id), null);
});

test("deleteFilmSimPhoto keeps the last photo", async () => {
  const owner = await createUser();
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 1);

  await assert.rejects(
    Mutation.deleteFilmSimPhoto(null, { filmSimId: filmSim.id, imageId: images[0].id }, ctx(owner)),
    /at least one photo/
  );
  assert.ok(await Image.findById(images[0]._id));
  assert.deepEqual(ids(await FilmSim.findById(filmSim._id)), [images[0].id]);
});

test("deleteFilmSimPhoto refuses non-owners and leaves the photo alone", async () => {
  const owner = await createUser();
  const stranger = await createUser();
  const { filmSim, images } = await createFilmSimWithPhotos(owner, 2);

  await assert.rejects(
    Mutation.deleteFilmSimPhoto(null, { filmSimId: filmSim.id, imageId: images[0].id }, ctx(stranger)),
    /Only the creator/
  );
  assert.ok(await Image.findById(images[0]._id));
});

// --- Presets -------------------------------------------------------------

test("setPresetCoverPhoto stores the chosen photo's URL as the thumbnail", async () => {
  const owner = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 2);

  await Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: samples[1].id }, ctx(owner));

  assert.equal((await Preset.findById(preset._id)).thumbnail, samples[1].url);
});

test("setPresetCoverPhoto accepts the before and after photos too", async () => {
  const owner = await createUser();
  const { preset, before: beforeImg } = await createPresetWithPhotos(owner, 0);

  await Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: beforeImg.id }, ctx(owner));

  assert.equal((await Preset.findById(preset._id)).thumbnail, beforeImg.url);
});

test("setPresetCoverPhoto lets an admin act, but not other members", async () => {
  const owner = await createUser();
  const stranger = await createUser();
  const admin = await createUser({ isAdmin: true });
  const { preset, samples } = await createPresetWithPhotos(owner, 1);
  const args = { presetId: preset.id, imageId: samples[0].id };

  await assert.rejects(Mutation.setPresetCoverPhoto(null, args, ctx(stranger)), /Only the creator/);
  await Mutation.setPresetCoverPhoto(null, args, ctx(admin));
  assert.equal((await Preset.findById(preset._id)).thumbnail, samples[0].url);
});

test("setPresetCoverPhoto rejects a photo that belongs to something else", async () => {
  const owner = await createUser();
  const { preset } = await createPresetWithPhotos(owner, 1);
  const { images } = await createFilmSimWithPhotos(owner, 1);

  await assert.rejects(
    Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: images[0].id }, ctx(owner)),
    /not on this preset/
  );
});

test("clearPresetCoverPhoto puts the card back on the after image", async () => {
  const owner = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 1);
  await Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: samples[0].id }, ctx(owner));

  await Mutation.clearPresetCoverPhoto(null, { presetId: preset.id }, ctx(owner));

  assert.equal((await Preset.findById(preset._id)).thumbnail, undefined);
});

test("deletePresetPhoto removes a sample photo and clears it as the cover", async () => {
  const owner = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 2);
  await Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: samples[0].id }, ctx(owner));

  await Mutation.deletePresetPhoto(null, { presetId: preset.id, imageId: samples[0].id }, ctx(owner));

  const saved = await Preset.findById(preset._id);
  assert.deepEqual(ids(saved), [samples[1].id]);
  assert.equal(saved.thumbnail, undefined);
  assert.equal(await Image.findById(samples[0]._id), null);
});

test("deletePresetPhoto keeps a different cover in place", async () => {
  const owner = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 2);
  await Mutation.setPresetCoverPhoto(null, { presetId: preset.id, imageId: samples[1].id }, ctx(owner));

  await Mutation.deletePresetPhoto(null, { presetId: preset.id, imageId: samples[0].id }, ctx(owner));

  assert.equal((await Preset.findById(preset._id)).thumbnail, samples[1].url);
});

test("deletePresetPhoto refuses the before and after photos", async () => {
  const owner = await createUser();
  const { preset, before: beforeImg, after: afterImg } = await createPresetWithPhotos(owner, 1);

  for (const image of [beforeImg, afterImg]) {
    await assert.rejects(
      Mutation.deletePresetPhoto(null, { presetId: preset.id, imageId: image.id }, ctx(owner)),
      /before and after photos can't be deleted/
    );
    assert.ok(await Image.findById(image._id));
  }
});

test("photo mutations reject malformed ids", async () => {
  const owner = await createUser();
  await assert.rejects(
    Mutation.deletePresetPhoto(null, { presetId: "nope", imageId: "nope" }, ctx(owner)),
    /Invalid id/
  );
});

// --- Preset.sampleImages field resolver ---------------------------------

test("Preset.sampleImages returns photos in the preset's order", async () => {
  const owner = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 3);
  preset.sampleImages = [samples[2]._id, samples[0]._id, samples[1]._id];
  await preset.save();

  const resolved = await presetTypes.sampleImages(preset);

  assert.deepEqual(
    resolved.map((img) => img.id),
    [samples[2].id, samples[0].id, samples[1].id]
  );
});

// --- addPhotoToPreset ----------------------------------------------------

const uploadUrl = (name) =>
  `https://res.cloudinary.com/visor-test/image/upload/v1712345678/presets/${name}.jpg`;

test("addPhotoToPreset lets any member add a photo to the end of the samples", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test";
  const owner = await createUser();
  const member = await createUser();
  const { preset, samples } = await createPresetWithPhotos(owner, 1);

  const image = await Mutation.addPhotoToPreset(
    null,
    { presetId: preset.id, imageUrl: uploadUrl("beach"), caption: "  Galle at dusk  " },
    ctx(member)
  );

  assert.equal(image.publicId, "presets/beach");
  assert.equal(image.caption, "Galle at dusk");
  assert.equal(String(image.uploader), member.id);
  assert.deepEqual(ids(await Preset.findById(preset._id)), [samples[0].id, image.id]);
});

test("addPhotoToPreset refuses guests and photos hosted anywhere else", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test";
  const owner = await createUser();
  const { preset } = await createPresetWithPhotos(owner, 0);

  await assert.rejects(
    Mutation.addPhotoToPreset(null, { presetId: preset.id, imageUrl: uploadUrl("x") }, ctx(null)),
    /logged in/
  );
  for (const imageUrl of [
    "https://evil.example.com/image/upload/x.jpg",
    "http://res.cloudinary.com/visor-test/image/upload/x.jpg",
    "https://res.cloudinary.com/someone-else/image/upload/x.jpg",
    "not a url",
  ]) {
    await assert.rejects(
      Mutation.addPhotoToPreset(null, { presetId: preset.id, imageUrl }, ctx(owner)),
      /uploaded to VISOR/,
      imageUrl
    );
  }
  assert.equal(await Image.countDocuments({ "associatedWith.item": preset._id, isBeforeImage: false, isAfterImage: false }), 0);
});

test("addPhotoToPreset caps captions and the number of photos", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test";
  const owner = await createUser();
  const { preset } = await createPresetWithPhotos(owner, 0);

  await assert.rejects(
    Mutation.addPhotoToPreset(
      null,
      { presetId: preset.id, imageUrl: uploadUrl("long"), caption: "x".repeat(201) },
      ctx(owner)
    ),
    /up to 200 characters/
  );

  const filler = [];
  for (let i = 0; i < 50; i += 1) filler.push(new mongoose.Types.ObjectId());
  await Preset.updateOne({ _id: preset._id }, { $set: { sampleImages: filler } });
  await assert.rejects(
    Mutation.addPhotoToPreset(null, { presetId: preset.id, imageUrl: uploadUrl("one-more") }, ctx(owner)),
    /most photos/
  );
});
