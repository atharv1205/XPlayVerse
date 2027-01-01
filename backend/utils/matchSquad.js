import { SKILLS } from "./options.js";

const partOfDay = (date, timeZone) => {
  const hour = Number(
    new Intl.DateTimeFormat("en", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(date)
  );
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
};

// Returns null when the gamer has no games yet: that is "unknown", not a bad match.
export const matchSquad = (gamer, squad) => {
  if (!gamer?.games?.length) return null;

  let score = 0;
  const reasons = [];
  const add = (points, reason) => {
    score += points;
    reasons.push(reason);
  };

  const squadGame = squad.game.name.trim().toLowerCase();
  const played = gamer.games.find((g) => g.name.trim().toLowerCase() === squadGame);
  if (played) add(40, `You play ${played.name}`);

  if (squad.skill === "any") {
    add(20, "Any skill level is welcome");
  } else if (played) {
    const tiersApart = Math.abs(SKILLS.indexOf(played.skill) - SKILLS.indexOf(squad.skill));
    if (tiersApart === 0) add(20, "Same skill level");
    if (tiersApart === 1) add(10, "Close to your skill level");
  }

  if (gamer.region && gamer.region === squad.region) add(15, "Same region");

  if (gamer.timeZone && gamer.availability?.includes(partOfDay(new Date(squad.startsAt), gamer.timeZone))) {
    add(15, "Starts when you usually play");
  }

  if (gamer.playstyle && gamer.playstyle === squad.playstyle) add(10, "Same playstyle");

  return { score, reasons };
};
