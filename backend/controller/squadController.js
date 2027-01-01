import mongoose from "mongoose";
import Rating from "../models/Rating.js";
import Squad from "../models/Squad.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { notify } from "../utils/notify.js";
import { REMIND_BEFORE } from "../utils/sendReminders.js";
import { isOver, overCutoff, shapeSquads } from "../utils/squadShape.js";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const has = (ids, id) => ids.some((other) => other.equals(id));

const sendSquad = async (req, res, squad, status = 200) => {
  const [shaped] = await shapeSquads([squad], req.user);
  res.status(status).json(shaped);
};

// Tells every open page to reload this squad, then answers with it.
const sendChanged = (req, res, squad, status) => {
  req.app.get("io").emit("squad_updated", { _id: squad._id });
  return sendSquad(req, res, squad, status);
};

const notifyAbout = (req, squad, userIds, text) => notify(req.app.get("io"), userIds, text, `/squads/${squad._id}`);

const leaveChat = (req, userId, squad) =>
  req.app.get("io").in(`user:${userId}`).socketsLeave(`room:squad:${squad._id}`);

export const notifyClosed = (req, squad) =>
  notifyAbout(req, squad, squad.members.filter((id) => !id.equals(squad.host)), `"${squad.title}" was closed by the host`);

export const listSquads = async (req, res, next) => {
  try {
    const { game, region, platform, playstyle } = req.query;
    const mine = req.query.mine === "1";
    const filter = mine ? { members: req.user._id } : { status: "open", startsAt: { $gt: overCutoff() } };

    if (game) filter["game.name"] = new RegExp(escapeRegex(game), "i");
    if (region) filter.region = String(region);
    if (platform) filter.platform = String(platform);
    if (playstyle) filter.playstyle = String(playstyle);

    // shortcut: ranks only the 200 soonest squads (or your latest 200), add paging when the board gets that busy.
    const squads = await Squad.find(filter)
      .sort({ startsAt: mine ? -1 : 1 })
      .limit(200)
      .lean();

    const shaped = await shapeSquads(squads, req.user);
    shaped.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0) || a.startsAt - b.startsAt);
    res.json(shaped);
  } catch (err) {
    next(err);
  }
};

export const createSquad = async (req, res, next) => {
  try {
    const { game, title, description, region, platform, playstyle, skill, mic, size, startsAt } = req.body;
    const squad = new Squad({
      host: req.user._id,
      members: [req.user._id],
      game: { name: game?.name, image: game?.image },
      title,
      description,
      region,
      platform,
      playstyle,
      skill,
      mic,
      size,
      startsAt,
    });
    await squad.validate();

    // Ten minutes of slack, so "right now" still works after filling in the form.
    const wait = squad.startsAt - Date.now();
    if (wait < -10 * MINUTE) return res.status(400).json({ message: "The start time is in the past" });
    if (wait > 30 * DAY) return res.status(400).json({ message: "Pick a start time within the next 30 days" });
    // Nobody needs a reminder for a squad they just posted or joined.
    squad.reminded = wait <= REMIND_BEFORE;

    await squad.save();
    await sendChanged(req, res, squad, 201);
  } catch (err) {
    next(err);
  }
};

export const getSquad = async (req, res, next) => {
  try {
    const squad = await Squad.findById(req.params.id);
    if (!squad) return res.status(404).json({ message: "Squad not found" });
    await sendSquad(req, res, squad);
  } catch (err) {
    next(err);
  }
};

export const joinSquad = async (req, res, next) => {
  try {
    const me = req.user._id;

    // All conditions are in the filter, so two people can never take the same last seat.
    const joined = await Squad.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "open",
        startsAt: { $gt: overCutoff() },
        members: { $ne: me },
        removed: { $ne: me },
        $expr: { $lt: [{ $size: "$members" }, "$size"] },
      },
      { $push: { members: me } },
      { returnDocument: "after" }
    );

    if (joined) {
      await notifyAbout(req, joined, [joined.host], `${req.user.name} joined "${joined.title}"`);
      return await sendChanged(req, res, joined);
    }

    const squad = await Squad.findById(req.params.id);
    if (!squad) return res.status(404).json({ message: "Squad not found" });
    if (has(squad.members, me)) return await sendSquad(req, res, squad);

    let message = "This squad is full";
    if (has(squad.removed, me)) message = "The host removed you from this squad";
    else if (isOver(squad)) message = "This squad is over";
    else if (squad.status === "closed") message = "This squad is closed";
    res.status(409).json({ message });
  } catch (err) {
    next(err);
  }
};

export const leaveSquad = async (req, res, next) => {
  try {
    const squad = await Squad.findById(req.params.id);
    if (!squad) return res.status(404).json({ message: "Squad not found" });
    if (squad.host.equals(req.user._id)) {
      return res.status(400).json({ message: "The host cannot leave. Close the squad instead" });
    }
    // Leaving later would let a no-show dodge the rating.
    if (squad.startsAt <= new Date()) {
      return res.status(409).json({ message: "This squad has already started" });
    }

    const left = await Squad.findByIdAndUpdate(squad._id, { $pull: { members: req.user._id } }, { returnDocument: "after" });
    leaveChat(req, req.user._id, squad);
    await sendChanged(req, res, left);
  } catch (err) {
    next(err);
  }
};

// Finds the squad for a host-only action, or answers the request and returns null.
const findHosted = async (req, res) => {
  const squad = await Squad.findById(req.params.id);
  if (!squad) {
    res.status(404).json({ message: "Squad not found" });
  } else if (!squad.host.equals(req.user._id)) {
    res.status(403).json({ message: "Only the host can do this" });
  } else if (isOver(squad)) {
    res.status(409).json({ message: "This squad is over" });
  } else {
    return squad;
  }
  return null;
};

export const closeSquad = async (req, res, next) => {
  try {
    const squad = await findHosted(req, res);
    if (!squad) return;
    if (squad.status === "closed") return await sendSquad(req, res, squad);

    const closed = await Squad.findByIdAndUpdate(squad._id, { status: "closed" }, { returnDocument: "after" });
    await notifyClosed(req, closed);
    await sendChanged(req, res, closed);
  } catch (err) {
    next(err);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const squad = await findHosted(req, res);
    if (!squad) return;

    const { userId } = req.body;
    if (!mongoose.isObjectIdOrHexString(userId)) return res.status(400).json({ message: "Invalid id" });
    if (squad.host.equals(userId)) return res.status(400).json({ message: "The host cannot be removed" });
    // Removing later would let a host silence the players who can rate them.
    if (squad.startsAt <= new Date()) {
      return res.status(409).json({ message: "This squad has already started" });
    }

    const updated = await Squad.findOneAndUpdate(
      { _id: squad._id, members: userId },
      { $pull: { members: userId }, $addToSet: { removed: userId } },
      { returnDocument: "after" }
    );
    if (!updated) return res.status(400).json({ message: "That player is not in this squad" });

    leaveChat(req, userId, squad);
    await notifyAbout(req, squad, [userId], `You were removed from "${squad.title}"`);
    await sendChanged(req, res, updated);
  } catch (err) {
    next(err);
  }
};

export const ratePlayer = async (req, res, next) => {
  try {
    const { userId, showedUp, playAgain } = req.body;
    if (!mongoose.isObjectIdOrHexString(userId)) return res.status(400).json({ message: "Invalid id" });
    if (typeof showedUp !== "boolean" || typeof playAgain !== "boolean") {
      return res.status(400).json({ message: "showedUp and playAgain must be true or false" });
    }

    const squad = await Squad.findById(req.params.id);
    if (!squad) return res.status(404).json({ message: "Squad not found" });
    if (!has(squad.members, req.user._id)) {
      return res.status(403).json({ message: "Only members can rate this squad" });
    }
    if (req.user._id.equals(userId)) return res.status(400).json({ message: "You cannot rate yourself" });
    if (!has(squad.members, userId)) return res.status(400).json({ message: "That player is not in this squad" });
    if (squad.startsAt > new Date()) {
      return res.status(400).json({ message: "You can rate players after the squad starts" });
    }

    await Rating.updateOne(
      { squad: squad._id, from: req.user._id, to: userId },
      { showedUp, playAgain },
      { upsert: true }
    );
    res.json({ message: "Rating saved" });
  } catch (err) {
    next(err);
  }
};

export const myRatings = async (req, res, next) => {
  try {
    const squad = await Squad.findById(req.params.id);
    if (!squad) return res.status(404).json({ message: "Squad not found" });
    if (!has(squad.members, req.user._id)) {
      return res.status(403).json({ message: "Only members can see these ratings" });
    }
    res.json(
      await Rating.find({ squad: squad._id, from: req.user._id }).select("to showedUp playAgain -_id").lean()
    );
  } catch (err) {
    next(err);
  }
};
