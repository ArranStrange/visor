// config/jwt exits the process when JWT_SECRET is unset, and the resolver
// module graph pulls it in at require time, so this has to be set first.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-not-for-real-use";

const assert = require("node:assert/strict");
const { test, before, after, beforeEach, mock } = require("node:test");
const mongoose = require("mongoose");
const webpush = require("web-push");
const { MongoMemoryServer } = require("mongodb-memory-server");

const Discussion = require("../../../models/Discussion");
const FilmSim = require("../../../models/FilmSim");
const Notification = require("../../../models/Notification");
const Preset = require("../../../models/Preset");
const Report = require("../../../models/Report");
require("../../../models/Image");
require("../../../models/Comment");
require("../../../models/Tag");
const User = require("../../../models/User");
const UserList = require("../../../models/UserList");
const discussionMutations = require("../discussion/mutations");
const filmSimMutations = require("../filmSim/mutations");
const listMutations = require("../list/mutations");
const presetMutations = require("../preset/mutations");
const reportMutations = require("../report/mutations");
const notificationResolvers = require("../notification");
const push = require("../../../utils/push");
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

const createPreset = (creator, title = "Muted Greens") =>
  Preset.create({ title, slug: `preset-${(counter += 1)}`, creator: creator._id });

const createFilmSim = (creator, name = "Kodachrome 64") =>
  FilmSim.create({
    name,
    slug: `filmsim-${(counter += 1)}`,
    description: "Warm",
    creator: creator._id,
  });

const createThread = (owner, preset) =>
  Discussion.create({
    title: `Discussion: ${preset.title}`,
    linkedTo: { type: "preset", refId: preset._id },
    createdBy: owner._id,
    followers: [owner._id],
  });

const post = (author, discussion, content) =>
  discussionMutations.createPost(
    null,
    { input: { discussionId: discussion._id.toString(), content } },
    ctx(author)
  );

const inbox = (user) => Notification.find({ recipientId: user._id }).sort({ activityAt: -1 });

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Notification.syncIndexes();
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all(
    [Discussion, FilmSim, Notification, Preset, Report, User, UserList].map((m) =>
      m.deleteMany({})
    )
  );
});

test("a comment notifies the owner and followers, with the real post id", async () => {
  const owner = await createUser();
  const follower = await createUser();
  const author = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);
  await Discussion.updateOne({ _id: thread._id }, { $addToSet: { followers: follower._id } });

  const created = await post(author, await Discussion.findById(thread._id), "Lovely greens");

  const [toOwner] = await inbox(owner);
  assert.equal(toOwner.type, "DISCUSSION_OWNER_REPLY");
  assert.equal(toOwner.title, `${author.username} commented on your preset`);
  assert.equal(toOwner.message, "Lovely greens");
  assert.equal(String(toOwner.postId), String(created._id), "points at the real post");
  assert.equal(toOwner.link, `/discussions/${thread._id}`);
  assert.equal(toOwner.linkedItem.slug, preset.slug);

  const [toFollower] = await inbox(follower);
  assert.equal(toFollower.type, "DISCUSSION_REPLY");
  assert.equal(toFollower.title, `${author.username} replied in Muted Greens`);

  assert.equal((await inbox(author)).length, 0, "nobody is told about their own post");
});

test("posting follows the thread, so the commenter hears the answer", async () => {
  const owner = await createUser();
  const commenter = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);

  await post(commenter, thread, "Which camera?");
  await post(owner, await Discussion.findById(thread._id), "An X-T3");

  const [answer] = await inbox(commenter);
  assert.ok(answer, "the commenter is notified");
  assert.equal(answer.message, "An X-T3");
});

test("more replies in a thread collapse into one unread notification", async () => {
  const owner = await createUser();
  const a = await createUser();
  const b = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);

  await post(a, thread, "First");
  await post(b, await Discussion.findById(thread._id), "Second");
  await post(a, await Discussion.findById(thread._id), "Third");

  const notes = await inbox(owner);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].count, 3);
  assert.equal(notes[0].title, "3 new replies in Muted Greens");
  assert.equal(notes[0].message, `${a.username}: Third`);

  // Once read, the next reply starts a fresh notification.
  await notificationResolvers.Mutation.markNotificationRead(
    null,
    { input: { notificationId: notes[0]._id.toString() } },
    ctx(owner)
  );
  await post(b, await Discussion.findById(thread._id), "Fourth");
  assert.equal((await inbox(owner)).length, 2);
});

test("an @mention notifies that member, instead of a reply notification", async () => {
  const owner = await createUser();
  const mentioned = await createUser();
  const author = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);
  await Discussion.updateOne({ _id: thread._id }, { $addToSet: { followers: mentioned._id } });

  await post(
    author,
    await Discussion.findById(thread._id),
    `What do you think, @${mentioned.username.toUpperCase()}?`
  );

  const notes = await inbox(mentioned);
  assert.equal(notes.length, 1, "one notification, not two");
  assert.equal(notes[0].type, "MENTION");
  assert.equal(notes[0].title, `${author.username} mentioned you`);
});

test("a reply to a comment tells the comment's author", async () => {
  const owner = await createUser();
  const commenter = await createUser();
  const replier = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);
  await post(commenter, thread, "Does it suit portraits?");
  await Notification.deleteMany({});

  await discussionMutations.createReply(
    null,
    { input: { discussionId: thread._id.toString(), postIndex: 0, content: "Yes, skin looks great" } },
    ctx(replier)
  );

  const [note] = await inbox(commenter);
  assert.equal(note.title, `${replier.username} replied to your comment`);
  assert.equal(note.message, "Yes, skin looks great");
});

test("likes notify the creator once per person, grouped", async () => {
  const creator = await createUser();
  const fan = await createUser();
  const other = await createUser();
  const preset = await createPreset(creator, "Street Portrait");
  const id = preset._id.toString();

  await presetMutations.likePreset(null, { presetId: id }, ctx(fan));
  await presetMutations.likePreset(null, { presetId: id }, ctx(fan)); // repeat
  await presetMutations.unlikePreset(null, { presetId: id }, ctx(fan));
  await presetMutations.likePreset(null, { presetId: id }, ctx(fan)); // again
  let [note] = await inbox(creator);
  assert.equal(note.count, 1, "the same person never counts twice");
  assert.equal(note.title, `${fan.username} liked Street Portrait`);

  await presetMutations.likePreset(null, { presetId: id }, ctx(other));
  [note] = await inbox(creator);
  assert.equal(note.count, 2);
  assert.equal(note.title, `${other.username} and ${fan.username} liked Street Portrait`);
  assert.equal(note.link, `/preset/${preset.slug}`);
});

test("film sim likes notify too, and liking your own does not", async () => {
  const creator = await createUser();
  const fan = await createUser();
  const sim = await createFilmSim(creator);

  await filmSimMutations.likeFilmSim(null, { filmSimId: sim._id.toString() }, ctx(creator));
  assert.equal((await inbox(creator)).length, 0);

  await filmSimMutations.likeFilmSim(null, { filmSimId: sim._id.toString() }, ctx(fan));
  const [note] = await inbox(creator);
  assert.equal(note.type, "LIKE");
  assert.equal(note.link, `/filmsim/${sim.slug}`);
});

test("turning a kind off stops it", async () => {
  const creator = await createUser();
  const fan = await createUser();
  const preset = await createPreset(creator);

  const settings = await notificationResolvers.Mutation.updateNotificationSettings(
    null,
    { input: { likes: false } },
    ctx(creator)
  );
  assert.deepEqual(settings, {
    replies: true,
    mentions: true,
    likes: false,
    saves: true,
    drafts: true,
    push: true,
  });

  await presetMutations.likePreset(null, { presetId: preset._id.toString() }, ctx(fan));
  assert.equal((await inbox(creator)).length, 0);
});

test("a save to a private list stays anonymous; a public one names the saver", async () => {
  const creator = await createUser();
  const quiet = await createUser();
  const open = await createUser();
  const preset = await createPreset(creator, "Muted Greens");
  const privateList = await UserList.create({ name: "Mine", owner: quiet._id });
  const publicList = await UserList.create({ name: "Faves", owner: open._id, isPublic: true });

  await listMutations.addToUserList(
    null,
    { listId: privateList._id.toString(), presetIds: [preset._id.toString()] },
    ctx(quiet)
  );
  let [note] = await inbox(creator);
  assert.equal(note.title, "Someone saved Muted Greens");
  assert.ok(!note.title.includes("Mine"), "the list is never named");

  await listMutations.addToUserList(
    null,
    { listId: publicList._id.toString(), presetIds: [preset._id.toString()] },
    ctx(open)
  );
  [note] = await inbox(creator);
  assert.equal(note.count, 2);
  assert.equal(note.title, `${open.username} and 1 other saved Muted Greens`);
  assert.equal(note.message, "Saved to 2 lists");
});

test("an admin's edit tells the owner; the owner's own edit does not", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const preset = await createPreset(owner, "Muted Greens");

  await presetMutations.updatePreset(null, { id: preset._id.toString(), input: { description: "Mine" } }, ctx(owner));
  assert.equal((await inbox(owner)).length, 0);

  await presetMutations.updatePreset(null, { id: preset._id.toString(), input: { description: "Tidied" } }, ctx(admin));
  const [note] = await inbox(owner);
  assert.equal(note.type, "ADMIN_ACTION");
  assert.equal(note.title, "An admin edited your preset");
  assert.equal(note.message, '"Muted Greens"');
});

test("deleting content removes notifications about it, but keeps the admin notice", async () => {
  const owner = await createUser();
  const admin = await createUser({ isAdmin: true });
  const fan = await createUser();
  const preset = await createPreset(owner, "Muted Greens");
  await presetMutations.likePreset(null, { presetId: preset._id.toString() }, ctx(fan));
  assert.equal((await inbox(owner)).length, 1);

  await presetMutations.deletePreset(null, { id: preset._id.toString() }, ctx(admin));

  const notes = await inbox(owner);
  assert.equal(notes.length, 1, "the like notification is gone");
  assert.equal(notes[0].title, "An admin removed your preset");
  assert.equal(notes[0].link, null, "nothing to open any more");
});

test("resolving a report tells the reporter, and the creator if actioned, once", async () => {
  const creator = await createUser();
  const reporter = await createUser();
  const admin = await createUser({ isAdmin: true });
  const preset = await createPreset(creator);
  const report = await Report.create({
    reporter: reporter._id,
    targetType: "PRESET",
    targetId: preset._id,
    reason: "SPAM",
  });

  const resolve = () =>
    reportMutations.resolveReport(null, { reportId: report._id.toString(), status: "ACTIONED" }, ctx(admin));
  await resolve();
  await resolve();

  const toReporter = await inbox(reporter);
  assert.equal(toReporter.length, 1, "not twice");
  assert.equal(toReporter[0].message, "We've taken action on the preset you reported.");
  const toCreator = await inbox(creator);
  assert.equal(toCreator.length, 1);
  assert.match(toCreator[0].message, /reported for spam/);
});

test("the list shows the post that caused it, with its sender", async () => {
  const owner = await createUser();
  const author = await createUser();
  const preset = await createPreset(owner);
  const thread = await createThread(owner, preset);
  await post(owner, thread, "Owner's opening post");
  await post(author, await Discussion.findById(thread._id), "The reply that matters");

  const page = await notificationResolvers.Query.getNotifications(null, { userId: "ignored" }, ctx(owner));
  const [note] = page.notifications;
  assert.equal(note.post.content, "The reply that matters", "not the thread's first post");
  assert.equal(note.sender.username, author.username);
  assert.equal(page.unreadCount, 1);
});

test("reading sets readAt, which the cleanup index expires after 90 days", async () => {
  const owner = await createUser();
  const fan = await createUser();
  const preset = await createPreset(owner);
  await presetMutations.likePreset(null, { presetId: preset._id.toString() }, ctx(fan));

  await notificationResolvers.Mutation.markAllNotificationsRead(null, { input: { userId: "x" } }, ctx(owner));
  const [note] = await inbox(owner);
  assert.ok(note.readAt instanceof Date);

  const indexes = await Notification.collection.indexes();
  const ttl = indexes.find((i) => i.key.readAt === 1);
  assert.equal(ttl.expireAfterSeconds, 90 * 24 * 60 * 60);
});

test("someone else's notification can't be read or deleted", async () => {
  const owner = await createUser();
  const stranger = await createUser();
  const fan = await createUser();
  const preset = await createPreset(owner);
  await presetMutations.likePreset(null, { presetId: preset._id.toString() }, ctx(fan));
  const [note] = await inbox(owner);

  await assert.rejects(
    notificationResolvers.Mutation.deleteNotification(null, { input: { notificationId: note._id.toString() } }, ctx(stranger)),
    /not found/i
  );
});

test("there is no public way to create a notification", () => {
  const typeDefs = require("../../typeDefs/notification").loc.source.body;
  assert.ok(!/createNotification/.test(typeDefs));
  assert.equal(notificationResolvers.Mutation.createNotification, undefined);
});

test("push subscriptions only accept real push services", async () => {
  const member = await createUser();
  const save = (endpoint) =>
    notificationResolvers.Mutation.savePushSubscription(
      null,
      { subscription: { endpoint, keys: { p256dh: "p", auth: "a" } } },
      ctx(member)
    );

  await assert.rejects(save("https://169.254.169.254/latest"), /isn't supported/);
  await assert.rejects(save("http://fcm.googleapis.com/fcm/send/x"), /isn't supported/);
  await assert.rejects(save("https://fcm.googleapis.com.evil.test/x"), /isn't supported/);
  assert.equal(await save("https://fcm.googleapis.com/fcm/send/abc"), true);
  assert.equal(await save("https://web.push.apple.com/abc"), true);

  const stored = await User.findById(member._id).select("+pushSubscriptions");
  assert.equal(stored.pushSubscriptions.length, 2);
});

test("a notification is pushed to the member's devices, and dead ones are forgotten", async (t) => {
  const keys = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;
  push.resetForTests();
  t.after(() => {
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    push.resetForTests();
    mock.restoreAll();
  });

  const creator = await createUser();
  const fan = await createUser();
  await User.updateOne(
    { _id: creator._id },
    {
      $set: {
        pushSubscriptions: [
          { endpoint: "https://fcm.googleapis.com/fcm/send/live", keys: { p256dh: "p", auth: "a" } },
          { endpoint: "https://fcm.googleapis.com/fcm/send/dead", keys: { p256dh: "p", auth: "a" } },
        ],
      },
    }
  );

  const sent = [];
  mock.method(webpush, "sendNotification", async (subscription, body) => {
    if (subscription.endpoint.endsWith("dead")) {
      throw Object.assign(new Error("gone"), { statusCode: 410 });
    }
    sent.push(JSON.parse(body));
  });

  const preset = await createPreset(creator, "Muted Greens");
  await presetMutations.likePreset(null, { presetId: preset._id.toString() }, ctx(fan));

  assert.equal(sent.length, 1);
  assert.equal(sent[0].title, `${fan.username} liked Muted Greens`);
  assert.equal(sent[0].url, `/preset/${preset.slug}`);
  assert.equal(sent[0].badge, 1);
  assert.equal(await notificationResolvers.Query.pushPublicKey(), keys.publicKey);

  const stored = await User.findById(creator._id).select("+pushSubscriptions");
  assert.deepEqual(
    stored.pushSubscriptions.map((s) => s.endpoint),
    ["https://fcm.googleapis.com/fcm/send/live"]
  );
});
