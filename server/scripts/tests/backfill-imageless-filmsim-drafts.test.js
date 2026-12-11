const assert = require("node:assert/strict");
const test = require("node:test");

const { PENDING_QUERY } = require("../backfill-imageless-filmsim-drafts");
const { PUBLIC_FILM_SIM_CLAUSE } = require("../../schema/resolvers/filmSim/services/visibility");

test("selects public film sims (legacy ones included) with no pictures", () => {
  assert.deepEqual(PENDING_QUERY, {
    isPublic: { $ne: false },
    sampleImages: { $in: [null, []] },
  });
});

test("uses the same definition of public as the resolvers", () => {
  // If these drift, the script could miss film sims the site shows publicly.
  assert.deepEqual(PENDING_QUERY.isPublic, PUBLIC_FILM_SIM_CLAUSE.isPublic);
});
