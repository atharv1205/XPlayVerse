import { fallbackGames } from "./fallbackGames.js";

const MINUTE = 60 * 1000;
const MAX_CACHED = 200;
const cache = new Map();

const toGame = (game) => ({
  id: game.id,
  name: game.name,
  background_image: game.background_image ?? null,
  rating: game.rating ?? null,
  released: game.released ?? null,
  genres: (game.genres ?? []).map(({ id, name }) => ({ id, name })),
});

// Order: fresh cache, RAWG, old cache, built-in list.
const getGames = async (params, maxAge, fallback) => {
  const key = new URLSearchParams(params).toString();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < maxAge) return { games: cached.games, source: "rawg" };

  if (process.env.RAWG_KEY) {
    try {
      const res = await fetch(`https://api.rawg.io/api/games?key=${process.env.RAWG_KEY}&${key}`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const games = (await res.json()).results.map(toGame);

      cache.delete(key);
      cache.set(key, { at: Date.now(), games });
      if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
      return { games, source: "rawg" };
    } catch (err) {
      console.error("RAWG error:", err.message);
    }
  }

  return cached ? { games: cached.games, source: "rawg" } : { games: fallback, source: "fallback" };
};

export const trendingGames = () =>
  getGames({ ordering: "-added", page_size: 40 }, 6 * 60 * MINUTE, fallbackGames);

export const searchGames = (text) => {
  const search = text.trim().toLowerCase();
  const matches = fallbackGames.filter((game) => game.name.toLowerCase().includes(search));
  return getGames({ search, page_size: 20 }, 10 * MINUTE, matches);
};
