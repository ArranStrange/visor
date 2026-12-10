const assert = require("node:assert/strict");
const test = require("node:test");

const {
  normalizeMyCameras,
  MAX_CAMERAS,
} = require("../services/cameraList");
const { UserInputError } = require("../../../../utils/errors");

test("camera names resolve to catalogue spellings, in the user's order", () => {
  assert.deepEqual(normalizeMyCameras(["xt3", "Fujifilm X100V"]), [
    "X-T3",
    "X100V",
  ]);
});

test("the same body written two ways is kept once", () => {
  assert.deepEqual(normalizeMyCameras(["X-T3", "xt3", "X-E4"]), [
    "X-T3",
    "X-E4",
  ]);
});

test("null and an empty list clear the cameras", () => {
  assert.deepEqual(normalizeMyCameras(null), []);
  assert.deepEqual(normalizeMyCameras([]), []);
});

test("unknown bodies, non-lists and overlong lists are rejected", () => {
  assert.throws(() => normalizeMyCameras(["X-T3", "Nikon Z6"]), UserInputError);
  assert.throws(() => normalizeMyCameras("X-T3"), UserInputError);
  assert.throws(() => normalizeMyCameras([42]), UserInputError);
  assert.throws(
    () => normalizeMyCameras(Array(MAX_CAMERAS + 1).fill("X-T3")),
    UserInputError
  );
});
