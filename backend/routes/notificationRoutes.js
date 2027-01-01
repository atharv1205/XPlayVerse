import express from "express";
import { listNotifications, markAllRead } from "../controller/notificationController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", listNotifications);
router.post("/read", markAllRead);

export default router;
