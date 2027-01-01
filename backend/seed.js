// Fills a local database with demo gamers, squads, posts and chats: npm run seed
// Running it again replaces only the demo accounts and what belongs to them.
import "dotenv/config";
import fs from "fs";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Message from "./models/Message.js";
import Notification from "./models/Notification.js";
import Post from "./models/Post.js";
import Rating from "./models/Rating.js";
import Room from "./models/Rooms.js";
import Squad from "./models/Squad.js";
import User from "./models/User.js";

const DEMO_DOMAIN = "@demo.xplayverse.test";
const HOUR = 60 * 60 * 1000;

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

// username, name, region, time zone, languages, platforms, playstyle, mic, availability, games, bio
const gamers = [
  ["riya", "Riya Sharma", "India", "Asia/Kolkata", ["English", "Hindi"], ["PC"], "competitive", true, ["evening", "night"],
    [["Valorant", "advanced"], ["Apex Legends", "intermediate"]], "Controller main. Calm comms, no shouting."],
  ["kabir", "Kabir Mehta", "India", "Asia/Kolkata", ["English", "Hindi"], ["PC", "Mobile"], "casual", true, ["night"],
    [["Valorant", "intermediate"], ["Minecraft", "pro"]], "Here for a laugh after work."],
  ["mei", "Mei Tanaka", "Asia", "Asia/Tokyo", ["Japanese", "English"], ["PlayStation", "Switch"], "learning", false, ["evening"],
    [["Monster Hunter: World", "beginner"], ["Overwatch 2", "intermediate"]], "New to co-op games and happy to be told what to do."],
  ["lukas", "Lukas Weber", "Europe", "Europe/Berlin", ["German", "English"], ["PC"], "competitive", true, ["evening"],
    [["Counter-Strike 2", "pro"], ["Valorant", "advanced"]], "IGL. I watch the replay after every loss."],
  ["sofia", "Sofia Rossi", "Europe", "Europe/Rome", ["Italian", "English"], ["PC", "PlayStation"], "casual", true, ["afternoon", "evening"],
    [["It Takes Two", "beginner"], ["Rocket League", "intermediate"]], "Weekend player, good snacks."],
  ["jay", "Jay Carter", "North America", "America/New_York", ["English"], ["Xbox", "PC"], "casual", true, ["evening", "night"],
    [["Helldivers 2", "advanced"], ["Fortnite", "intermediate"]], "For democracy, mostly after nine."],
  ["valentina", "Valentina Cruz", "South America", "America/Sao_Paulo", ["Portuguese", "Spanish", "English"], ["PC"], "competitive", true, ["night"],
    [["League of Legends", "advanced"], ["Valorant", "intermediate"]], "Support main who also shotcalls."],
  ["omar", "Omar Haddad", "Middle East", "Asia/Dubai", ["Arabic", "English"], ["PlayStation", "Mobile"], "learning", false, ["evening", "night"],
    [["EA Sports FC 25", "intermediate"], ["Fortnite", "beginner"]], "Text chat is easier for me than voice."],
];

// game, title, description, host, other members, size, hours from now, platform, playstyle, skill, mic
const upcoming = [
  ["Valorant", "Ranked push, need two calm players", "Gold to Plat. We play three games and stop, win or lose.", "riya", ["kabir", "lukas"], 5, 2, "PC", "competitive", "advanced", true],
  ["Minecraft", "Building a harbour town", "Creative server, bring ideas for boats.", "kabir", ["riya"], 8, 5, "PC", "casual", "any", false],
  ["Counter-Strike 2", "Premier five stack", "Looking for an AWPer who holds angles.", "lukas", ["sofia"], 5, 9, "PC", "competitive", "pro", true],
  ["Helldivers 2", "Level 7 missions, chill group", "", "jay", ["lukas", "sofia", "kabir"], 4, 14, "PC", "casual", "intermediate", true],
  ["Monster Hunter: World", "First hunts together", "All of us are new. No rushing through the story.", "mei", [], 4, 21, "PlayStation", "learning", "beginner", false],
  ["League of Legends", "Flex queue, need a jungler", "Friendly, but we do try to win.", "valentina", ["jay"], 5, 28, "PC", "competitive", "advanced", true],
  ["EA Sports FC 25", "Pro Clubs evening", "", "omar", ["mei"], 6, 34, "PlayStation", "learning", "any", false],
  ["It Takes Two", "Looking for one partner", "Start to finish over a few evenings.", "sofia", [], 2, 44, "PC", "casual", "beginner", true],
];

const past = [
  ["Valorant", "Friday unrated", "", "riya", ["kabir", "lukas", "valentina"], 5, -50, "PC", "casual", "any", true],
  ["Fortnite", "Zero build trios", "", "jay", ["omar", "sofia"], 3, -75, "PC", "casual", "any", true],
  ["Overwatch 2", "Quick play warm-up", "", "mei", ["riya", "jay"], 5, -100, "PlayStation", "learning", "any", false],
];
const noShows = ["valentina"];

const posts = [
  ["riya", "Two seats left tonight. If you have been meaning to get out of Gold, this is your sign.", 0, ["kabir", "lukas"], [["kabir", "Warming up already"]]],
  ["lukas", "Replay review tip: watch the round before the one you lost. That is usually where it went wrong.", null, ["riya", "sofia", "valentina"], [["riya", "Saving this one"]]],
  ["mei", "I finally beat my first big monster. It only took five tries.", null, ["sofia", "jay", "omar"], [["sofia", "Five is quick!"]]],
  ["sofia", "What is your favourite couch co-op game for two people?", null, ["mei"], [["jay", "Overcooked, if you want to stop being friends"]]],
];

const rooms = {
  "Looking for group": [
    ["kabir", "Anyone up for something relaxed tonight?"],
    ["riya", "We have two seats open in the ranked squad"],
    ["kabir", "I said relaxed, Riya"],
  ],
  "Tips and tricks": [
    ["mei", "How do you all practise aim on a controller?"],
    ["lukas", "Ten minutes in the range before every session. Short and daily works best."],
    ["mei", "Thank you, I will try that"],
  ],
};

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

  // 2. Accounts keep their id, so a browser that is logged in as a demo gamer stays logged in.
  const hash = await bcrypt.hash(password, 10);
  const users = {};
  for (const [username, name, region, timeZone, languages, platforms, playstyle, mic, availability, games, bio] of gamers) {
    const email = `${username}${DEMO_DOMAIN}`;
    const user = (await User.findOne({ email })) ?? new User({ email });
    user.set({
      name,
      username: `${username}_demo`,
      password: hash,
      lastLogin: new Date(),
      isVerified: ["riya", "lukas"].includes(username),
      gamer: {
        bio, region, timeZone, languages, platforms, playstyle, mic, availability,
        games: games.map(([game, skill]) => ({ name: game, skill })),
      },
    });
    users[username] = await user.save();
  }

  // 3. Squads, and ratings for the ones that are over.
  const addSquad = ([game, title, description, host, others, size, hours, platform, playstyle, skill, mic]) =>
    Squad.create({
      game: { name: game },
      title, description, size, platform, playstyle, skill, mic,
      host: users[host],
      members: [host, ...others].map((name) => users[name]),
      region: users[host].gamer.region,
      startsAt: new Date(Date.now() + hours * HOUR),
    });

  const squads = [];
  for (const row of upcoming) squads.push(await addSquad(row));

  for (const row of past) {
    const squad = await addSquad(row);
    const names = [row[3], ...row[4]];
    for (const from of names) {
      if (noShows.includes(from)) continue;
      for (const to of names) {
        if (from === to) continue;
        const showedUp = !noShows.includes(to);
        await Rating.create({ squad, from: users[from], to: users[to], showedUp, playAgain: showedUp });
      }
    }
  }

  // 4. Posts and chat rooms.
  for (const [i, [author, caption, squad, likes, comments]] of posts.entries()) {
    const createdAt = new Date(Date.now() - (i * 5 + 1) * HOUR);
    await Post.create({
      userId: users[author],
      caption,
      squad: squad === null ? undefined : squads[squad],
      likes: likes.map((name) => users[name]),
      comments: comments.map(([name, text]) => ({ userId: users[name], text, createdAt })),
      createdAt,
    });
  }
  for (const [room, messages] of Object.entries(rooms)) {
    await Room.updateOne({ name: room }, {}, { upsert: true });
    for (const [name, content] of messages) {
      const user = users[name];
      await Message.create({ room, content, userId: user, author: user.username, time: new Date().toISOString() });
    }
  }

  console.log(`Demo data is ready. Log in with ${gamers.map(([username]) => username + DEMO_DOMAIN).join(", ")}`);
  console.log("The password of all of them is DEMO_PASSWORD (backend/.env or backend/.env.example).");
};

run()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
