import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { makeUser, startApp } from "./helpers.js";
import Post from "../models/Post.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";
import { keepDemoData } from "../utils/demoData.js";

let app;
before(async () => { app = await startApp("demo"); });
after(() => app.stop());

const counts = () => Promise.all([User, Squad, Post].map((model) => model.countDocuments()));
const expire = (filter) => Squad.updateOne(filter, { startsAt: new Date(Date.now() - 48 * 60 * 60 * 1000), status: "closed" });

test("demo data is added once and leaves real people's data alone", async () => {
  const real = await makeUser();
  const post = await Post.create({ userId: real, caption: "Mine" });

  await keepDemoData();
  const first = await counts();
  assert.deepEqual(first, [9, 11, 11]);
  await keepDemoData();
  assert.deepEqual(await counts(), first);

  assert.ok(await Post.exists({ _id: post._id, caption: "Mine" }));
  assert.equal(await User.countDocuments({ isVerified: true }), 0);
});

test("a demo squad that is over is posted again, unless a real player joined it", async () => {
  const real = await User.findOne({ email: /@example.test$/ });
  const quiet = await Squad.findOne({ title: "Building a harbour town" });
  const joined = await Squad.findOne({ title: "Premier five stack" });
  await expire({ _id: quiet._id });
  await expire({ _id: joined._id });
  await Squad.updateOne({ _id: joined._id }, { $push: { members: real._id } });
  const before = await Squad.countDocuments();

  await keepDemoData();

  assert.equal(await Squad.countDocuments(), before + 1);
  const again = await Squad.findById(quiet._id);
  assert.equal(again.status, "open");
  assert.ok(again.startsAt > new Date());
  const kept = await Squad.findById(joined._id);
  assert.ok(kept.startsAt < new Date() && kept.members.some((id) => id.equals(real._id)));
});
