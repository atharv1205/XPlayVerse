// Fills a local database with demo gamers, squads, posts and chats: npm run seed
// Running it again replaces only the demo accounts and what belongs to them.
import "dotenv/config";
import fs from "fs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Message from "./models/Message.js";
import Notification from "./models/Notification.js";
import Post from "./models/Post.js";
import Rating from "./models/Rating.js";
import Squad from "./models/Squad.js";
import User from "./models/User.js";
import { DEMO_DOMAIN, addDemoData, demoEmails } from "./utils/demoData.js";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

let dbHost;
try {
  dbHost = new URL(process.env.URL).hostname;
} catch {
  fail("Seed refused: URL is missing or is not a single MongoDB address.");
}
if (!["localhost", "127.0.0.1", "mongo"].includes(dbHost)) {
  fail(`Seed refused: it only runs on a local database, not on "${dbHost}".`);
}

const example = dotenv.parse(fs.readFileSync(new URL("./.env.example", import.meta.url)));
const password = process.env.DEMO_PASSWORD || example.DEMO_PASSWORD;

const run = async () => {
  await mongoose.connect(process.env.URL);

  // 1. Remove what earlier runs made.
  const old = await User.find({ email: { $regex: `${DEMO_DOMAIN.replaceAll(".", "\\.")}$` } }).distinct("_id");
  const oldSquads = await Squad.find({ host: { $in: old } }).distinct("_id");
  await Rating.deleteMany({ $or: [{ squad: { $in: oldSquads } }, { from: { $in: old } }, { to: { $in: old } }] });
  await Message.deleteMany({ $or: [{ userId: { $in: old } }, { room: { $in: oldSquads.map((id) => `squad:${id}`) } }] });
  await Squad.deleteMany({ _id: { $in: oldSquads } });
  await Post.deleteMany({ userId: { $in: old } });
  await Notification.deleteMany({ user: { $in: old } });

  // 2. Add everything again.
  await addDemoData(password);
  await User.updateMany({ email: { $in: demoEmails.filter((email) => /^(riya|lukas)@/.test(email)) } }, { isVerified: true });

  console.log(`Demo data is ready. Log in with ${demoEmails.join(", ")}`);
  console.log("The password of all of them is DEMO_PASSWORD (backend/.env or backend/.env.example).");
};

run()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
