const assert = require("node:assert/strict");
const { test, beforeEach, afterEach } = require("node:test");

// Replace the Cloudinary SDK in the require cache so no test reaches the API.
const sdkPath = require.resolve("cloudinary");
let calls;
let nextResult;
require.cache[sdkPath] = {
  id: sdkPath,
  filename: sdkPath,
  loaded: true,
  exports: {
    v2: {
      uploader: {
        destroy: async (publicId, options) => {
          calls.push({ publicId, options });
          if (nextResult instanceof Error) throw nextResult;
          return nextResult;
        },
      },
    },
  },
};

const { destroyImage, isConfigured } = require("../cloudinaryAssets");

const ENV_KEYS = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
let savedEnv;

const configure = () => {
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test";
  process.env.CLOUDINARY_API_KEY = "key";
  process.env.CLOUDINARY_API_SECRET = "secret";
};

beforeEach(() => {
  calls = [];
  nextResult = { result: "ok" };
  savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  ENV_KEYS.forEach((k) => delete process.env[k]);
});

afterEach(() => {
  ENV_KEYS.forEach((k) => {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  });
});

test("keeps the file and skips the API when credentials are missing", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test"; // a cloud name alone is not enough
  assert.equal(isConfigured(), false);
  assert.deepEqual(await destroyImage("filmsims/abc"), {
    deleted: false,
    reason: "not configured",
  });
  assert.equal(calls.length, 0);
});

test("deletes with the configured credentials and invalidates the CDN copy", async () => {
  configure();
  assert.equal(isConfigured(), true);

  assert.deepEqual(await destroyImage("filmsims/abc"), { deleted: true, reason: undefined });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].publicId, "filmsims/abc");
  assert.equal(calls[0].options.api_secret, "secret");
  assert.equal(calls[0].options.invalidate, true);
});

test("treats an asset that is already gone as deleted", async () => {
  configure();
  nextResult = { result: "not found" };
  assert.equal((await destroyImage("filmsims/gone")).deleted, true);
});

test("never throws when Cloudinary errors", async () => {
  configure();
  nextResult = new Error("network down");
  assert.deepEqual(await destroyImage("filmsims/abc"), {
    deleted: false,
    reason: "network down",
  });
});

test("ignores an empty publicId", async () => {
  configure();
  assert.equal((await destroyImage("")).deleted, false);
  assert.equal(calls.length, 0);
});

test("cloudinaryPublicId reads the public id from an upload URL", () => {
  const { cloudinaryPublicId } = require("../cloudinaryAssets");
  process.env.CLOUDINARY_CLOUD_NAME = "visor-test";
  assert.equal(
    cloudinaryPublicId("https://res.cloudinary.com/visor-test/image/upload/v123/presets/abc.jpg"),
    "presets/abc"
  );
  assert.equal(
    cloudinaryPublicId("https://res.cloudinary.com/visor-test/image/upload/presets/abc.webp"),
    "presets/abc"
  );
  assert.equal(cloudinaryPublicId("https://res.cloudinary.com/other/image/upload/abc.jpg"), null);
  assert.equal(cloudinaryPublicId("https://example.com/visor-test/image/upload/abc.jpg"), null);
});
