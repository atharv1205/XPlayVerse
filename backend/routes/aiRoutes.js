import express from "express";
import { getRecommendations, parseSquad, smartReply } from "../controller/aiController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { aiLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

router.use(authMiddleware, aiLimiter);

router.post("/parse-squad", parseSquad);
router.post("/smart-reply", smartReply);
router.post("/recommend", getRecommendations);

export default router;
