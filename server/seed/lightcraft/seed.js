// Seeds Visor with the LightCraft looks: six photographers, their presets
// and film sims, lists that mix them, likes and a few discussion replies.
//
//   node seed/lightcraft/seed.js            dry run: checks everything, writes nothing
//   node seed/lightcraft/seed.js --apply    uploads images and creates it all
//   node seed/lightcraft/seed.js --remove   deletes everything a previous --apply made
//
// Add --batch <folder> (e.g. --batch street) to work on a later batch kept in
// its own folder beside this script, with its own content.js, images, xmp,
// parsed-presets.json and manifest.json. Each batch is removed on its own.
// A batch can post as accounts an earlier batch made: a user with
// existing: true is looked up by username, and --remove leaves it alone.
//
// Content goes through the same resolvers the app uses (uploadPreset,
// uploadFilmSim, createUserList, addToUserList, createPost, likes), so it
// looks exactly like something a person uploaded. Everything created is
// recorded in manifest.json, which --remove reads.
//
// Before running: node_modules/.bin/vite-node seed/lightcraft/parseXmp.ts
// (from client/) must have written parsed-presets.json, the preset settings
// exactly as Visor's upload page reads them from ./xmp.

// The resolver modules pull in config/jwt, which exits when this is unset.
// Nothing here signs tokens.
process.env.JWT_SECRET = process.env.JWT_SECRET || "seed-script-not-used";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, "../../.env"), quiet: true });

const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const User = require("../../models/User");
const Preset = require("../../models/Preset");
const FilmSim = require("../../models/FilmSim");
const UserList = require("../../models/UserList");
const Discussion = require("../../models/Discussion");
const Image = require("../../models/Image");
const Tag = require("../../models/Tag");

const presetMutations = require("../../schema/resolvers/preset/mutations");
const filmSimMutations = require("../../schema/resolvers/filmSim/mutations");
const listMutations = require("../../schema/resolvers/list/mutations");
const postMutations = require("../../schema/resolvers/discussion/mutations/postMutations");
const { addLike } = require("../../utils/likes");

const batchArg = process.argv.indexOf("--batch");
const BATCH = batchArg > -1 ? process.argv[batchArg + 1] : null;
if (BATCH !== null && !/^[a-z0-9-]+$/.test(BATCH || "")) {
  throw new Error("--batch needs a folder name such as street");
}
const HERE = BATCH ? path.join(__dirname, BATCH) : __dirname;
const content = require(path.join(HERE, "content"));

const MANIFEST = path.join(HERE, "manifest.json");
const IMAGES = path.join(HERE, "images");
const XMP_DIR = path.join(HERE, "xmp");
const PARSED = path.join(HERE, "parsed-presets.json");

const mode = process.argv.includes("--apply")
  ? "apply"
  : process.argv.includes("--remove")
    ? "remove"
    : "dry";

const log = (...a) => console.log(...a);
const DAY = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------- manifest

const emptyManifest = () => ({
  users: {},
  reusedUsers: {},
  presets: {},
  filmSims: {},
  lists: [],
  images: [],
  cloudinary: [],
  tags: [],
});
const loadManifest = () =>
  fs.existsSync(MANIFEST)
    ? { ...emptyManifest(), ...JSON.parse(fs.readFileSync(MANIFEST, "utf8")) }
    : emptyManifest();
const saveManifest = (m) => fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2));

// --------------------------------------------------------------- uploading

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.VITE_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.VITE_CLOUDINARY_API_KEY,
    api_secret: process.env.VITE_CLOUDINARY_API_SECRET,
  });
};

const upload = async (manifest, file, uploadPreset, resourceType = "image") => {
  // Unsigned, through the same named upload presets the app's pages use,
  // so files land with the same folders and rules as a real upload.
  const res = await cloudinary.uploader.unsigned_upload(file, uploadPreset, {
    resource_type: resourceType,
  });
  manifest.cloudinary.push({ publicId: res.public_id, resourceType });
  saveManifest(manifest);
  return { url: res.secure_url, publicId: res.public_id };
};

const img = (folder, name) => path.join(IMAGES, folder, name);

// ----------------------------------------------------------------- checks

async function check() {
  const problems = [];
  const parsed = fs.existsSync(PARSED) ? JSON.parse(fs.readFileSync(PARSED, "utf8")) : null;
  if (!parsed) problems.push("parsed-presets.json is missing: run parseXmp.ts first");

  for (const u of content.users.filter((x) => x.existing)) {
    if (!(await User.exists({ username: u.username }))) {
      problems.push(`existing account not found: ${u.username}`);
    }
  }
  const fresh = content.users.filter((x) => !x.existing);
  const usernames = fresh.map((u) => u.username);
  const emails = fresh.map(emailFor);
  const taken = await User.find(
    { $or: [{ username: { $in: usernames } }, { email: { $in: emails } }] },
    { username: 1 }
  ).lean();
  const manifest = loadManifest();
  for (const t of taken) {
    const key = fresh.find((u) => u.username === t.username)?.key;
    if (!key || manifest.users[key] !== String(t._id)) {
      problems.push(`username or email already in use: ${t.username}`);
    }
  }

  for (const p of content.presets) {
    for (const f of [p.before].map((n) => img("before", n))) {
      if (!fs.existsSync(f)) problems.push(`${p.title}: missing before image ${f}`);
    }
    for (const n of [p.after, ...p.samples]) {
      if (!fs.existsSync(img("after", n))) problems.push(`${p.title}: missing image after/${n}`);
    }
    if (!fs.existsSync(path.join(XMP_DIR, `${p.title}.xmp`))) {
      problems.push(`${p.title}: missing xmp/${p.title}.xmp`);
    }
    if (parsed && !parsed[p.title]) problems.push(`${p.title}: not in parsed-presets.json`);
    const slug = p.title.toLowerCase().replace(/\s+/g, "-");
    if (!manifest.presets[p.key] && (await Preset.exists({ slug }))) {
      problems.push(`${p.title}: a preset with slug "${slug}" already exists (it would get a suffixed slug)`);
    }
  }
  for (const f of content.filmSims) {
    for (const n of f.samples) {
      if (!fs.existsSync(img("after", n))) problems.push(`${f.name}: missing image after/${n}`);
    }
    if (!manifest.filmSims[f.key] && (await FilmSim.exists({ name: f.name }))) {
      problems.push(`${f.name}: a film sim with this name already exists`);
    }
  }
  return { problems, parsed };
}

const emailFor = (u) => `${u.username}@example.com`;

// ------------------------------------------------------------------ apply

async function apply(parsed) {
  configureCloudinary();
  const manifest = loadManifest();
  const users = {};
  const now = Date.now();

  // Users, spread over the last two months.
  for (const [i, u] of content.users.entries()) {
    if (u.existing) {
      const found = await User.findOne({ username: u.username });
      manifest.reusedUsers[u.key] = String(found._id);
      saveManifest(manifest);
      users[u.key] = found;
      continue;
    }
    let doc = manifest.users[u.key] ? await User.findById(manifest.users[u.key]) : null;
    if (!doc) {
      doc = new User({
        username: u.username,
        email: emailFor(u),
        // Not meant for signing in; nobody holds this password.
        password: crypto.randomBytes(24).toString("base64url"),
        bio: u.bio,
        instagram: u.instagram,
        cameras: u.cameras,
        primaryCamera: u.primaryCamera,
        emailVerified: true,
      });
      await doc.save();
      manifest.users[u.key] = String(doc._id);
      saveManifest(manifest);
      await backdate(User, doc._id, now - (60 - i * 4) * DAY);
      log(`  user ${u.username}`);
    }
    users[u.key] = doc;
  }

  const tagsBefore = new Set((await Tag.find({}, { _id: 1 }).lean()).map((t) => String(t._id)));
  const items = {};

  // Presets.
  for (const [i, p] of content.presets.entries()) {
    if (manifest.presets[p.key]) {
      items[p.key] = { kind: "preset", id: manifest.presets[p.key] };
      continue;
    }
    const user = users[p.owner];
    const beforeImage = await upload(manifest, img("before", p.before), "PresetBeforeAndAfter");
    const afterImage = await upload(manifest, img("after", p.after), "PresetBeforeAndAfter");
    const sampleImages = [];
    for (const n of p.samples) {
      sampleImages.push(await upload(manifest, img("after", n), "PresetBeforeAndAfter"));
    }
    const xmp = await upload(manifest, path.join(XMP_DIR, `${p.title}.xmp`), "PresetBeforeAndAfter", "raw");
    const { settings, toneCurve, colorGrading } = parsed[p.title];

    const preset = await presetMutations.uploadPreset(
      null,
      {
        title: p.title,
        description: p.description,
        settings,
        toneCurve,
        colorGrading,
        notes: p.notes,
        tags: p.tags.map((t) => t.toLowerCase()),
        beforeImage,
        afterImage,
        sampleImages,
        xmpUrl: xmp.url,
      },
      { user }
    );
    manifest.presets[p.key] = String(preset._id);
    saveManifest(manifest);
    await User.updateOne({ _id: user._id }, { $addToSet: { uploadedPresets: preset._id } });
    await backdate(Preset, preset._id, now - (40 - i * 5) * DAY);
    items[p.key] = { kind: "preset", id: String(preset._id) };
    log(`  preset ${p.title} by ${user.username}`);
  }

  // Film sims.
  for (const [i, f] of content.filmSims.entries()) {
    if (manifest.filmSims[f.key]) {
      items[f.key] = { kind: "filmSim", id: manifest.filmSims[f.key] };
      continue;
    }
    const user = users[f.owner];
    const sampleImages = [];
    for (const n of f.samples) {
      sampleImages.push(await upload(manifest, img("after", n), "FilmSimSamples"));
    }
    const sim = await filmSimMutations.uploadFilmSim(
      null,
      {
        name: f.name,
        description: f.description,
        tags: f.tags.map((t) => t.toLowerCase()),
        settings: f.settings,
        notes: f.notes,
        sampleImages,
        compatibleSensors: f.compatibleSensors,
      },
      { user }
    );
    manifest.filmSims[f.key] = String(sim._id);
    saveManifest(manifest);
    await User.updateOne({ _id: user._id }, { $addToSet: { uploadedFilmSims: sim._id } });
    await backdate(FilmSim, sim._id, now - (38 - i * 6) * DAY);
    items[f.key] = { kind: "filmSim", id: String(sim._id) };
    log(`  film sim ${f.name} by ${user.username}`);
  }

  // Tags the uploads created that weren't there before, for --remove.
  const tagsAfter = await Tag.find({}, { _id: 1 }).lean();
  for (const t of tagsAfter) {
    if (!tagsBefore.has(String(t._id)) && !manifest.tags.includes(String(t._id))) {
      manifest.tags.push(String(t._id));
    }
  }
  saveManifest(manifest);

  // Images the resolvers created, for --remove.
  const ids = [...Object.values(manifest.presets), ...Object.values(manifest.filmSims)];
  manifest.images = (
    await Image.find({ "associatedWith.item": { $in: ids } }, { _id: 1 }).lean()
  ).map((d) => String(d._id));
  saveManifest(manifest);

  // Lists. Only new ones; a re-run leaves existing lists alone.
  if (manifest.lists.length === 0) {
    for (const [i, l] of content.lists.entries()) {
      const user = users[l.owner];
      const list = await listMutations.createUserList(
        null,
        { input: { name: l.name, description: l.description, isPublic: true } },
        { user }
      );
      manifest.lists.push(String(list.id || list._id));
      saveManifest(manifest);
      await listMutations.addToUserList(
        null,
        {
          listId: String(list.id || list._id),
          presetIds: l.presets.map((k) => items[k].id),
          filmSimIds: l.filmSims.map((k) => items[k].id),
        },
        { user }
      );
      await backdate(UserList, list.id || list._id, now - (20 - i * 4) * DAY);
      log(`  list "${l.name}" by ${user.username}`);
    }
  }

  // Likes (idempotent: addLike ignores a repeat).
  for (const [key, likers] of Object.entries(content.likes)) {
    const item = items[key];
    const model = item.kind === "preset" ? Preset : FilmSim;
    // Someone may have deleted a seeded item since; leave it out.
    if (!(await model.exists({ _id: item.id }))) {
      log(`  ! ${key} no longer exists, skipped its likes`);
      continue;
    }
    for (const k of likers) {
      await addLike(model, item.id, users[k], item.kind);
    }
  }
  log("  likes added");

  // Replies on each item's discussion, only where the seed hasn't posted yet.
  // Reused accounts post elsewhere too, so only count this batch's items:
  // every discussion here belongs to a seeded item, and a reply from any
  // seed account means this batch has posted there already.
  const seededIds = new Set([
    ...Object.values(manifest.users),
    ...Object.values(manifest.reusedUsers),
  ]);
  for (const [key, thread] of Object.entries(content.posts)) {
    const discussion = await Discussion.findOne({ "linkedTo.refId": items[key].id });
    if (!discussion) {
      log(`  ! no discussion found for ${key}, skipped its replies`);
      continue;
    }
    const already = (discussion.posts || []).some((p) => seededIds.has(String(p.userId)));
    if (already) continue;
    for (const [who, text] of thread) {
      await postMutations.createPost(
        null,
        { input: { discussionId: String(discussion._id), content: text } },
        { user: users[who] }
      );
    }
    log(`  ${thread.length} replies on ${key}`);
  }

  log(`\nDone. Manifest: ${MANIFEST}`);
}

// Moves createdAt back so the feed doesn't show everything as "just now".
async function backdate(model, id, when) {
  const at = new Date(when + Math.floor(Math.random() * 6 * 60 * 60 * 1000));
  await model.collection.updateOne(
    { _id: new mongoose.Types.ObjectId(String(id)) },
    { $set: { createdAt: at, updatedAt: at } }
  );
}

// ------------------------------------------------------------------ remove

async function remove() {
  const m = loadManifest();
  configureCloudinary();
  const presetIds = Object.values(m.presets);
  const simIds = Object.values(m.filmSims);
  const userIds = Object.values(m.users);

  const d1 = await Discussion.deleteMany({ "linkedTo.refId": { $in: [...presetIds, ...simIds] } });
  const d2 = await UserList.deleteMany({ _id: { $in: m.lists } });
  const d3 = await Image.deleteMany({ _id: { $in: m.images } });
  const d4 = await Preset.deleteMany({ _id: { $in: presetIds } });
  const d5 = await FilmSim.deleteMany({ _id: { $in: simIds } });
  // Take seeded users' likes and replies off anything else they touched.
  await Preset.updateMany({ likes: { $in: userIds } }, { $pull: { likes: { $in: userIds } } });
  await FilmSim.updateMany({ likes: { $in: userIds } }, { $pull: { likes: { $in: userIds } } });
  const d6 = await User.deleteMany({ _id: { $in: userIds } });
  // Accounts borrowed from an earlier batch stay; drop what this batch gave them.
  const reused = Object.values(m.reusedUsers || {});
  if (reused.length) {
    await User.updateMany(
      { _id: { $in: reused } },
      {
        $pull: {
          uploadedPresets: { $in: presetIds },
          uploadedFilmSims: { $in: simIds },
          customLists: { $in: m.lists },
          favouriteLists: { $in: m.lists },
        },
      }
    );
  }
  // Tags only if nothing else uses them now.
  let tagsRemoved = 0;
  for (const t of m.tags) {
    const used =
      (await Preset.exists({ tags: t })) || (await FilmSim.exists({ tags: t }));
    if (!used) tagsRemoved += (await Tag.deleteOne({ _id: t })).deletedCount;
  }
  // Deleting from Cloudinary needs a valid API key and secret, which the app
  // itself never uses. If they're rejected, the files are listed instead.
  let files = 0;
  const leftover = [];
  for (const c of m.cloudinary) {
    try {
      await cloudinary.uploader.destroy(c.publicId, { resource_type: c.resourceType });
      files += 1;
    } catch {
      leftover.push(c.publicId);
    }
  }
  if (leftover.length) {
    fs.writeFileSync(path.join(HERE, "cloudinary-leftover.json"), JSON.stringify(leftover, null, 2));
    log(`${leftover.length} Cloudinary files could not be deleted; listed in cloudinary-leftover.json`);
  }
  log(
    `Removed: ${d6.deletedCount} users, ${d4.deletedCount} presets, ${d5.deletedCount} film sims, ` +
      `${d2.deletedCount} lists, ${d1.deletedCount} discussions, ${d3.deletedCount} image records, ` +
      `${tagsRemoved} tags, ${files} Cloudinary files.`
  );
  fs.renameSync(MANIFEST, `${MANIFEST}.removed-${Date.now()}`);
}

// ------------------------------------------------------------------- main

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    if (mode === "remove") {
      await remove();
      return;
    }
    const { problems, parsed } = await check();
    const manifest = loadManifest();
    const already = Object.keys(manifest.users).length > 0;

    log(`Mode: ${mode === "apply" ? "APPLY (writes to the live database and Cloudinary)" : "dry run (writes nothing)"}`);
    log(already ? "A manifest exists: anything already created is skipped.\n" : "");
    if (BATCH) log(`Batch: ${BATCH}`);
    log(`Users (${content.users.length}):`);
    for (const u of content.users) {
      log(`  ${u.username}  ${u.existing ? "(existing account)" : (u.cameras || []).join(", ")}`);
    }
    log(`\nPresets (${content.presets.length}):`);
    for (const p of content.presets) {
      log(`  ${p.title}  by ${p.owner}  before/after + ${p.samples.length} samples  tags: ${p.tags.join(", ")}`);
    }
    log(`\nFilm sims (${content.filmSims.length}):`);
    for (const f of content.filmSims) {
      log(`  ${f.name}  by ${f.owner}  ${f.settings.filmSimulation}  ${f.samples.length} samples`);
    }
    log(`\nLists (${content.lists.length}):`);
    for (const l of content.lists) {
      log(`  "${l.name}" by ${l.owner}: ${l.presets.length} presets, ${l.filmSims.length} film sims`);
    }
    const nPosts = Object.values(content.posts).reduce((a, t) => a + t.length, 0);
    const nLikes = Object.values(content.likes).reduce((a, t) => a + t.length, 0);
    const nUploads = content.presets.reduce((a, p) => a + 3 + p.samples.length, 0) +
      content.filmSims.reduce((a, f) => a + f.samples.length, 0);
    log(`\nReplies: ${nPosts}   Likes: ${nLikes}   Cloudinary uploads: ${nUploads}`);

    if (problems.length) {
      log(`\nProblems (${problems.length}):`);
      for (const p of problems) log(`  ! ${p}`);
      if (mode === "apply") throw new Error("Not applying while there are problems.");
    } else {
      log("\nChecks passed: usernames free, all images and preset files present.");
    }

    if (mode === "apply") await apply(parsed);
    else log("\nNothing written. Run with --apply to create it.");
  } finally {
    await mongoose.disconnect();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
