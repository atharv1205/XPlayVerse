import { askGemini } from "../utils/gemini.js";
import { PLATFORMS, PLAYSTYLES, REGIONS, SKILLS, isTimeZone } from "../utils/options.js";
import { searchGames } from "../utils/rawg.js";

// Returns the trimmed text, or answers 400 and returns null.
const readText = (res, value, max) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (text && text.length <= max) return text;
  res.status(400).json({ message: text ? `Please use at most ${max} characters` : "Please write something first" });
  return null;
};

export const smartReply = async (req, res, next) => {
  try {
    const message = readText(res, req.body.message, 1000);
    if (!message) return;

    const replies = await askGemini(
      "Write 3 short, friendly replies to the chat message you receive. Return only a JSON array of strings.",
      message,
      { json: true }
    );
    res.json(Array.isArray(replies) ? replies.filter((reply) => typeof reply === "string").slice(0, 3) : []);
  } catch (err) {
    next(err);
  }
};

export const getRecommendations = async (req, res, next) => {
  try {
    const query = readText(res, req.body.query, 500);
    if (!query) return;

    const games = (await searchGames(query)).games.slice(0, 6);
    const gamesTable = games
      .map(
        (g) =>
          `${g.name} | rating: ${g.rating || "N/A"} | released: ${g.released || "N/A"} | genres: ${
            g.genres.map((genre) => genre.name).join(", ") || "N/A"
          }`
      )
      .join("\n");

    const aiText = await askGemini(
      `The user describes what they want to play.

RAWG game data:
${gamesTable || "No matches"}

Task:
1. Explain which games best match the user's request.
2. Recommend 5 games with one-line reasons for each.`,
      query
    );

    res.json({ ok: true, aiText, rawgResults: games });
  } catch (err) {
    next(err);
  }
};

const oneOf = (list, value) => (list.includes(value) ? value : null);
const textOrNull = (value, max) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);

// The time must carry its own offset, otherwise it would be read in the server's time zone.
const startOrNull = (value) => {
  if (typeof value !== "string" || !/T.*(Z|[+-]\d\d:?\d\d)$/.test(value)) return null;
  const time = Date.parse(value);
  return time > Date.now() - 10 * 60 * 1000 ? new Date(time).toISOString() : null;
};

// The model can answer anything, so every field is checked and unknown values become null.
export const cleanParsedSquad = (answer) => {
  const squad = answer && typeof answer === "object" ? answer : {};
  return {
    game: textOrNull(squad.game, 100),
    title: textOrNull(squad.title, 80),
    region: oneOf(REGIONS, squad.region),
    platform: oneOf(PLATFORMS, squad.platform),
    playstyle: oneOf(PLAYSTYLES, squad.playstyle),
    skill: oneOf([...SKILLS, "any"], squad.skill),
    mic: typeof squad.mic === "boolean" ? squad.mic : null,
    size: Number.isInteger(squad.size) && squad.size >= 2 && squad.size <= 10 ? squad.size : null,
    startsAt: startOrNull(squad.startsAt),
  };
};

export const parseSquad = async (req, res, next) => {
  try {
    const text = readText(res, req.body.text, 500);
    if (!text) return;

    const timeZone = [req.user.gamer?.timeZone, req.body.timeZone].find(isTimeZone) ?? "UTC";
    const now = new Date();
    const localNow = now.toLocaleString("en-GB", { timeZone, dateStyle: "full", timeStyle: "long" });

    const answer = await askGemini(
      `Turn the user's message into a squad post for a game. Return one JSON object with these keys.
Use null for everything the message does not say. Do not guess.
game: full official name of the game
title: short title for the post, at most 80 characters
region: one of ${JSON.stringify(REGIONS)}
platform: one of ${JSON.stringify(PLATFORMS)}
playstyle: one of ${JSON.stringify(PLAYSTYLES)}
skill: one of ${JSON.stringify([...SKILLS, "any"])}
mic: true or false
size: total number of players including the writer, 2 to 10 ("need 3 more" means 4)
startsAt: ISO 8601 date and time in UTC, ending in Z

It is now ${now.toISOString()}. The user's time zone is ${timeZone}, where it is ${localNow}.
Times in the message are in the user's time zone. A time without a date means the next time it comes up.`,
      text,
      { json: true }
    );
    res.json(cleanParsedSquad(answer));
  } catch (err) {
    next(err);
  }
};
