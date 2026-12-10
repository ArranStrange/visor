// Runs seed.js --batch <name> --apply, then --remove, against a throwaway
// in-memory database with Cloudinary faked. Accounts the batch borrows from
// an earlier batch are created first as stand-ins. Never touches live data.
//   node seed/lightcraft/_test-apply-batch.js street
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const S = path.join(__dirname, "../..");
const { MongoMemoryServer } = require(require.resolve("mongodb-memory-server", { paths: [S] }));
const mongoose = require(require.resolve("mongoose", { paths: [S] }));
const batch = process.argv[2];
const manifest = path.join(__dirname, batch, "manifest.json");
if (fs.existsSync(manifest)) throw new Error(`${manifest} exists: this would mix test and live ids`);

(async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  const content = require(path.join(__dirname, batch, "content"));
  for (const u of content.users.filter((x) => x.existing)) {
    await mongoose.connection.db.collection("users").insertOne({
      username: u.username, email: `${u.username}@example.com`, password: "x", emailVerified: true,
      uploadedPresets: [], uploadedFilmSims: [], customLists: [], favouriteLists: [],
    });
  }
  const run = (mode) => new Promise((resolve) => {
    const child = spawn(process.execPath, ["-e", `
      const cloud = require(require.resolve("cloudinary", { paths: [${JSON.stringify(S)}] })).v2;
      let n = 0;
      cloud.uploader.unsigned_upload = async (f) => ({ secure_url: "https://example.test/" + (++n), public_id: "fake/" + n });
      cloud.uploader.destroy = async () => ({ result: "ok" });
      process.argv.push("--batch", ${JSON.stringify(batch)}, ${JSON.stringify(mode)});
      require(${JSON.stringify(path.join(__dirname, "seed.js"))});
    `], { env: { ...process.env, MONGODB_URI: uri }, stdio: "inherit" });
    const timer = setTimeout(() => { console.log(`! ${mode} still running after 4 minutes, stopping it`); child.kill(); }, 240000);
    child.on("exit", (code) => { clearTimeout(timer); resolve(code); });
  });

  const report = async (label) => {
    const db = mongoose.connection.db;
    const c = (n, q = {}) => db.collection(n).countDocuments(q);
    const borrowed = await db.collection("users").find({ username: { $in: content.users.filter((x) => x.existing).map((x) => x.username) } }).toArray();
    const d = await db.collection("discussions").find({}).toArray();
    console.log(label, {
      users: await c("users"), presets: await c("presets"), filmsims: await c("filmsims"), lists: await c("userlists"),
      discussions: d.length, posts: d.reduce((a, x) => a + (x.posts || []).length, 0),
      likedPresets: await c("presets", { likeCount: { $gt: 0 } }),
      borrowedUploads: borrowed.reduce((a, u) => a + (u.uploadedPresets || []).length + (u.uploadedFilmSims || []).length, 0),
    });
  };

  console.log("apply exit:", await run("--apply"));
  await report("after apply:");
  console.log("remove exit:", await run("--remove"));
  await report("after remove:");
  for (const f of fs.readdirSync(path.join(__dirname, batch))) {
    if (f.startsWith("manifest.json")) fs.rmSync(path.join(__dirname, batch, f));
  }
  await mongoose.disconnect();
  await mongod.stop();
})().catch((e) => { console.error(e); process.exit(1); });
