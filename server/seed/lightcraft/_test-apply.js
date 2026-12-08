// Runs seed.js --apply (or MODE) against a throwaway in-memory database with
// Cloudinary faked, then prints what it made. Never touches the live data.
const path = require("path");
const S = path.join(__dirname, "../..");
const { MongoMemoryServer } = require(require.resolve("mongodb-memory-server", { paths: [S] }));
const mongoose = require(require.resolve("mongoose", { paths: [S] }));
(async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  const cloud = require(require.resolve("cloudinary", { paths: [S] })).v2;
  let n = 0;
  cloud.uploader.unsigned_upload = async (f) => ({ secure_url: `https://example.test/${++n}-${path.basename(f)}`, public_id: `fake/${n}` });
  cloud.uploader.destroy = async () => ({ result: "ok" });
  const realDisconnect = mongoose.disconnect.bind(mongoose);
  mongoose.disconnect = async () => {
    const db = mongoose.connection.db;
    const count = async (c, q = {}) => db.collection(c).countDocuments(q);
    const p = await db.collection("presets").findOne({ title: "Matte Stone" });
    const d = await db.collection("discussions").find({}).toArray();
    const lists = await db.collection("userlists").find({}).toArray();
    console.log("\n--- in-memory check ---");
    console.log({
      users: await count("users"), presets: await count("presets"), filmsims: await count("filmsims"),
      lists: lists.map((l) => `${l.name}: ${l.presets.length}p/${l.filmSims.length}f public=${l.isPublic}`),
      discussions: d.length, posts: d.reduce((a, x) => a + (x.posts || []).length, 0),
      images: await count("images"), tags: await count("tags"),
      badTags: await count("tags", { category: { $nin: ["preset", "film", "camera"] } }),
      matteStone: { slug: p.slug, exp: p.settings.exposure, shadows: p.settings.shadows, likeCount: p.likeCount, curve: p.toneCurve.rgb.map((q) => [q.x, q.y]), before: !!p.beforeImage, after: !!p.afterImage, samples: p.sampleImages.length, xmp: p.xmpUrl },
    });
    await realDisconnect();
    await mongod.stop();
    process.exit(0);
  };
  process.argv.push(process.env.MODE || "--apply");
  require(path.join(__dirname, "seed.js"));
})();
