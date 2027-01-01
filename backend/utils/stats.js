import Squad from "../models/Squad.js";
import Rating from "../models/Rating.js";

// Returns a Map of user id to { squadsPlayed, showUpRate, playAgain }.
export const getStats = async (userIds) => {
  const [squads, ratings] = await Promise.all([
    Squad.find({
      members: { $in: userIds },
      startsAt: { $lte: new Date() },
      "members.1": { $exists: true },
    })
      .select("members status")
      .lean(),
    Rating.find({ to: { $in: userIds } }).select("squad to showedUp playAgain").lean(),
  ]);

  const people = new Map(userIds.map((id) => [String(id), { played: 0, playAgain: 0, rated: new Map() }]));

  for (const rating of ratings) {
    const person = people.get(String(rating.to));
    const votes = person.rated.get(String(rating.squad)) || { yes: 0, total: 0 };
    votes.total += 1;
    if (rating.showedUp) votes.yes += 1;
    person.rated.set(String(rating.squad), votes);
    if (rating.playAgain) person.playAgain += 1;
  }

  for (const squad of squads) {
    for (const id of squad.members) {
      const person = people.get(String(id));
      // A closed squad may have been called off, so it counts only once someone rated it.
      if (person && (squad.status === "open" || person.rated.has(String(squad._id)))) person.played += 1;
    }
  }

  const stats = new Map();
  for (const [id, { played, playAgain, rated }] of people) {
    const present = [...rated.values()].filter((votes) => votes.yes * 2 >= votes.total).length;
    stats.set(id, {
      squadsPlayed: played,
      showUpRate: rated.size ? Math.round((present / rated.size) * 100) : null,
      playAgain,
    });
  }
  return stats;
};
