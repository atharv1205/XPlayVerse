import User from "../models/User.js";
import { matchSquad } from "./matchSquad.js";
import { PUBLIC_FIELDS, publicUser } from "./publicUser.js";
import { getStats } from "./stats.js";

const SQUAD_HOURS = 6;

// Squads that started before this moment are over.
export const overCutoff = () => new Date(Date.now() - SQUAD_HOURS * 60 * 60 * 1000);

export const isOver = (squad) => squad.startsAt <= overCutoff();

// Turns squad documents into what the API returns. Members are looked up here instead of
// with populate, because populate drops deleted users and would change the number of seats.
export const shapeSquads = async (squads, viewer) => {
  const ids = [...new Set(squads.flatMap((squad) => [squad.host, ...squad.members]).map(String))];
  const [users, stats] = await Promise.all([
    User.find({ _id: { $in: ids } }).select(PUBLIC_FIELDS).lean(),
    getStats(ids),
  ]);
  const people = new Map(users.map((u) => [String(u._id), { ...publicUser(u), stats: stats.get(String(u._id)) }]));
  const person = (id) => people.get(String(id)) ?? null;

  return squads.map((squad) => ({
    _id: squad._id,
    host: person(squad.host),
    game: squad.game,
    title: squad.title,
    description: squad.description,
    region: squad.region,
    platform: squad.platform,
    playstyle: squad.playstyle,
    skill: squad.skill,
    mic: squad.mic,
    size: squad.size,
    members: squad.members.map(person),
    startsAt: squad.startsAt,
    status: squad.status,
    createdAt: squad.createdAt,
    updatedAt: squad.updatedAt,
    isFull: squad.members.length >= squad.size,
    isOver: isOver(squad),
    match: matchSquad(viewer?.gamer, squad),
  }));
};
