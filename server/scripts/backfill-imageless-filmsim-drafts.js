/**
 * Move public film sims that have no sample images to draft.
 *
 * With drafts, the rule is that no film sim is public without a picture. Film
 * sims uploaded before that rule could go public with none; this script turns
 * them into drafts. Their creators still see them, can still pack them into
 * loadouts, and can publish them again once they add a picture.
 *
 * Existing loadout slots keep working: a slot reference doesn't depend on
 * visibility.
 *
 * Safety properties:
 *  - Dry run is the DEFAULT. Pass --write to actually update documents.
 *  - Idempotent: only public (or legacy, field-less) film sims with an empty
 *    or absent sampleImages are touched, so a second run is a no-op.
 *  - Counts and a sample are logged before anything is written.
 *  - The precondition is re-asserted in the update itself, so a picture added
 *    between the read and the write keeps the film sim public.
 *
 * Usage:
 *   node server/scripts/backfill-imageless-filmsim-drafts.js            # dry run
 *   node server/scripts/backfill-imageless-filmsim-drafts.js --write    # apply
 */

const mongoose = require("mongoose");
const config = require("../config");
const FilmSim = require("../models/FilmSim");

const SAMPLE_SIZE = 10;

/** Public film sims with no sample images. */
const PENDING_QUERY = {
  isPublic: { $ne: false },
  sampleImages: { $in: [null, []] },
};

const run = async () => {
  const write = process.argv.includes("--write");
  const mode = write ? "WRITE" : "DRY RUN";

  if (!config.MONGO_URI) {
    throw new Error("MONGODB_URI is not set");
  }

  await mongoose.connect(config.MONGO_URI);

  try {
    const total = await FilmSim.countDocuments({});
    const candidates = await FilmSim.find(PENDING_QUERY)
      .select("_id name slug creator")
      .lean();

    console.log(`[backfill-imageless-filmsim-drafts] mode: ${mode}`);
    console.log(`  film sims total ............ ${total}`);
    console.log(`  public with no pictures .... ${candidates.length}`);

    for (const doc of candidates.slice(0, SAMPLE_SIZE)) {
      console.log(`    ${doc.slug ?? doc._id} (${doc.name})`);
    }
    if (candidates.length > SAMPLE_SIZE) {
      console.log(`    … and ${candidates.length - SAMPLE_SIZE} more`);
    }

    if (!write) {
      console.log(
        "[backfill-imageless-filmsim-drafts] dry run — nothing written. Re-run with --write to apply."
      );
      return;
    }

    const result = await FilmSim.updateMany(PENDING_QUERY, {
      $set: { isPublic: false },
    });

    console.log(
      `[backfill-imageless-filmsim-drafts] moved ${result.modifiedCount ?? 0} film sims to draft.`
    );
    console.log(
      `  remaining pending .......... ${await FilmSim.countDocuments(PENDING_QUERY)}`
    );
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  run().catch((error) => {
    console.error("[backfill-imageless-filmsim-drafts] failed", error);
    process.exitCode = 1;
  });
}

module.exports = { PENDING_QUERY };
