// Demo gamers, squads, posts and chats. Used by npm run seed, and by the live site when DEMO_DATA is "true".
import crypto from "crypto";
import bcrypt from "bcryptjs";
import Message from "../models/Message.js";
import Post from "../models/Post.js";
import Rating from "../models/Rating.js";
import Room from "../models/Rooms.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";
import { searchGames } from "./rawg.js";
import { isOver } from "./squadShape.js";

export const DEMO_DOMAIN = "@demo.xplayverse.test";
const HOUR = 60 * 60 * 1000;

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
  ["jay", "Helldivers tonight. Bring stratagems, leave the friendly fire at home.", 3, ["lukas", "sofia", "kabir"], [["kabir", "No promises"], ["lukas", "I am bringing the big gun"]]],
  ["valentina", "We won flex after being ten kills down. Never surrender at fifteen.", null, ["riya", "lukas", "omar"], [["riya", "This is the energy I need"]]],
  ["omar", "Does anyone else play better with the commentary turned off?", null, ["mei", "jay"], [["sofia", "Yes, music on and commentary off"]]],
  ["kabir", "The harbour town has a lighthouse now. Next up: a ferry that does not sink.", 1, ["riya", "mei", "sofia"], [["riya", "The last one was my fault"]]],
  ["lukas", "Small habit that helped my aim: same sensitivity for a whole month, no matter how bad the day is.", null, ["riya", "omar"], [["omar", "I change mine every week, so that explains it"]]],
  ["mei", "Thank you to everyone who waited for me to read the quest text. You know who you are.", null, ["sofia", "omar", "riya", "jay"], [["jay", "Take all the time you need"]]],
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

export const demoEmails = gamers.map(([username]) => username + DEMO_DOMAIN);

const squadFields = async ([game, title, description, host, others, size, hours, platform, playstyle, skill, mic], users) => {
  const { games } = await searchGames(game);
  return {
    game: { name: game, image: games.find(({ name }) => name.toLowerCase() === game.toLowerCase())?.background_image },
    title, description, size, platform, playstyle, skill, mic,
    host: users[host],
    members: [host, ...others].map((name) => users[name]),
    region: users[host].gamer.region,
    startsAt: new Date(Date.now() + hours * HOUR),
  };
};

// Posts each upcoming squad again once it is over. One that a real player joined stays as their history.
const postSquads = async (users) => {
  const demoIds = Object.values(users).map((user) => user._id);
  const squads = [];
  for (const row of upcoming) {
    const last = await Squad.findOne({ host: users[row[3]], title: row[1] }).sort({ startsAt: -1 });
    if (last && !isOver(last)) {
      squads.push(last);
      continue;
    }
    const fields = await squadFields(row, users);
    const onlyDemo = last?.members.every((id) => demoIds.some((demo) => demo.equals(id)));
    squads.push(onlyDemo ? await last.set({ ...fields, status: "open", reminded: false }).save() : await Squad.create(fields));
  }
  return squads;
};

export const addDemoData = async (password) => {
  // Accounts keep their id, so a browser that is logged in as a demo gamer stays logged in.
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
      gamer: {
        bio: `${bio} (Demo account)`, region, timeZone, languages, platforms, playstyle, mic, availability,
        games: games.map(([game, skill]) => ({ name: game, skill })),
      },
    });
    users[username] = await user.save();
  }

  const squads = await postSquads(users);

  // Squads that are over, with ratings.
  for (const row of past) {
    const squad = await Squad.create(await squadFields(row, users));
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

  for (const [room, messages] of Object.entries(rooms)) {
    await Room.updateOne({ name: room }, {}, { upsert: true });
    for (const [name, content] of messages) {
      const user = users[name];
      await Message.create({ room, content, userId: user, author: user.username, time: new Date().toISOString() });
    }
  }

  // Posts come last, because keepDemoData takes them as the sign that everything was added.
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
};

// Adds the demo data once, then keeps its squads upcoming. Never deletes anything.
export const keepDemoData = async () => {
  const found = await User.find({ email: { $in: demoEmails } });
  const ids = found.map((user) => user._id);
  // Nobody can log in to these accounts: the password is random and is not kept.
  if (found.length < gamers.length || !(await Post.exists({ userId: { $in: ids } }))) {
    return addDemoData(crypto.randomBytes(32).toString("hex"));
  }
  // The cleanup job deletes accounts that were not used for 180 days.
  await User.updateMany({ _id: { $in: ids } }, { lastLogin: new Date() });
  await postSquads(Object.fromEntries(found.map((user) => [user.email.replace(DEMO_DOMAIN, ""), user])));
};
