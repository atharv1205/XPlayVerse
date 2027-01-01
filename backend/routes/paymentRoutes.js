import express from "express";
import paypalClient from "../config/paypal.js";
import {
  createPaypalOrder,
  capturePaypalOrder,
} from "../controller/paymentController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware, (req, res, next) =>
  paypalClient ? next() : res.status(503).json({ message: "Payments are not available right now" })
);

router.post("/create-order", createPaypalOrder);
router.post("/capture-order", capturePaypalOrder);

export default router;
