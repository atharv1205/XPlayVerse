import express from "express";
import authMiddleware, { optionalAuth } from "../middleware/authMiddleware.js";
import { validateId } from "../middleware/validateId.js";
import { AVAILABILITY, PLATFORMS, PLAYSTYLES, REGIONS, SKILLS } from "../utils/options.js";
import {
  closeSquad,
  createSquad,
  getSquad,
  joinSquad,
  leaveSquad,
  listSquads,
  myRatings,
  ratePlayer,
  removeMember,
} from "../controller/squadController.js";

const router = express.Router();

router.param("id", validateId);

router.get("/options", (req, res) => {
  res.json({
    regions: REGIONS,
    platforms: PLATFORMS,
    playstyles: PLAYSTYLES,
    skills: SKILLS,
    availability: AVAILABILITY,
  });
});
router.get("/:id", optionalAuth, getSquad);

router.use(authMiddleware);

router.get("/", listSquads);
router.post("/", createSquad);
router.post("/:id/join", joinSquad);
router.post("/:id/leave", leaveSquad);
router.post("/:id/close", closeSquad);
router.post("/:id/remove", removeMember);
router.post("/:id/ratings", ratePlayer);
router.get("/:id/ratings", myRatings);

export default router;
