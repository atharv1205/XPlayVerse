import express from "express";
import { gameSearchLimiter } from "../middleware/rateLimiters.js";
import { searchGames, trendingGames } from "../utils/rawg.js";

const router = express.Router();

router.get("/trending", async (req, res, next) => {
  try {
    res.json(await trendingGames());
  } catch (err) {
    next(err);
  }
});

router.get("/search", gameSearchLimiter, async (req, res, next) => {
  try {
    const { q } = req.query;
    if (typeof q !== "string" || !q.trim()) return res.status(400).json({ message: "Type a game name" });
    res.json(await searchGames(q.slice(0, 100)));
  } catch (err) {
    next(err);
  }
});

export default router;
