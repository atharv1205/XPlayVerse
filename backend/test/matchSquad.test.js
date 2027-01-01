import assert from "node:assert/strict";
import { test } from "node:test";
import { matchSquad } from "../utils/matchSquad.js";

const gamer = {
  region: "India",
  timeZone: "Asia/Kolkata",
  playstyle: "competitive",
  availability: ["evening"],
  games: [{ name: "Valorant", skill: "intermediate" }],
};
// 14:00 UTC is 19:30 in Kolkata: evening
const squad = {
  game: { name: "valorant " },
  skill: "intermediate",
  region: "India",
  playstyle: "competitive",
  startsAt: new Date("2027-01-01T14:00:00Z"),
};
const nothing = { game: { name: "Chess" }, skill: "pro", region: "Europe", playstyle: "casual", startsAt: new Date("2027-01-01T04:00:00Z") };
const score = (changes) => matchSquad(gamer, { ...nothing, ...changes }).score;

test("a perfect match scores exactly 100 and explains every part", () => {
  const match = matchSquad(gamer, squad);
  assert.equal(match.score, 100);
  assert.equal(match.reasons.length, 5);
  assert.ok(match.reasons.includes("You play Valorant"));
});

test("a squad with nothing in common scores 0", () => {
  assert.deepEqual(matchSquad(gamer, nothing), { score: 0, reasons: [] });
});

test("each part adds its own points", () => {
  assert.equal(score({ game: squad.game }), 40);
  assert.equal(score({ game: squad.game, skill: "intermediate" }), 60);
  assert.equal(score({ game: squad.game, skill: "advanced" }), 50);
  assert.equal(score({ game: squad.game, skill: "beginner" }), 50);
  assert.equal(score({ skill: "any" }), 20);
  assert.equal(score({ region: "India" }), 15);
  assert.equal(score({ startsAt: squad.startsAt }), 15);
  assert.equal(score({ playstyle: "competitive" }), 10);
});

test("the start time is read in the gamer's own time zone", () => {
  const inZone = (timeZone, hour, availability) =>
    matchSquad({ ...gamer, timeZone, availability }, { ...nothing, startsAt: new Date(`2027-01-01T${hour}:00Z`) }).score;
  assert.equal(inZone("America/New_York", "14:00", ["evening"]), 0);
  assert.equal(inZone("America/New_York", "14:00", ["morning"]), 15);
  assert.equal(inZone("UTC", "00:30", ["night"]), 15);
  assert.equal(inZone("UTC", "05:59", ["night"]), 15);
  assert.equal(inZone("UTC", "06:00", ["morning"]), 15);
  assert.equal(inZone("UTC", "12:00", ["afternoon"]), 15);
  assert.equal(inZone("UTC", "17:00", ["evening"]), 15);
  assert.equal(inZone("UTC", "22:00", ["night"]), 15);
});

test("no profile or no games means no match at all", () => {
  assert.equal(matchSquad(undefined, squad), null);
  assert.equal(matchSquad(null, squad), null);
  assert.equal(matchSquad({ ...gamer, games: [] }, squad), null);
});

test("a profile with only games does not crash", () => {
  assert.equal(matchSquad({ games: gamer.games }, squad).score, 60);
});
