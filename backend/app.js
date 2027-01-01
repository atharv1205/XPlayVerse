import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import multer from "multer";
import passport from "passport";

import userRouter from "./routes/userRoutes.js";
import postRouter from "./routes/postRoutes.js";
import roomRouter from "./routes/roomRoutes.js";
import squadRouter from "./routes/squadRoutes.js";
import chatRouter from "./routes/chatRoutes.js";
import notificationRouter from "./routes/notificationRoutes.js";
import gameRouter from "./routes/gameRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

import initGooglePassport from "./config/passportGoogle.js";
import { checkOrigin } from "./middleware/checkOrigin.js";

import { fileURLToPath } from "url";
import fs from "fs";
import path from "path";
import http from "http";
import { Server } from "socket.io";
import { socketHandler } from "./sockets/socketHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// On Render the site and the API share one address, which Render provides.
if (!process.env.FRONTEND_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.FRONTEND_URL = process.env.RENDER_EXTERNAL_URL;
}
const FRONTEND_URL = process.env.FRONTEND_URL;

export const app = express();

// Render puts one proxy in front of the app. Without this every visitor shares one rate limit.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
    exposedHeaders: ["Retry-After"],
  })
);
app.use(checkOrigin);
app.use(express.json());
app.use(cookieParser());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

initGooglePassport(passport);
app.use(passport.initialize());

export const server = http.createServer(app);

export const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.set("io", io);
socketHandler(io);

// The built site, when it is there. Without it this server is only the API.
const site = path.join(__dirname, "../frontend/dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(path.join(site, "index.html"))) {
  app.use("/assets", express.static(path.join(site, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
  app.use(express.static(site));
  app.get(/^\/(?!api(\/|$)|uploads\/)/, (req, res) => {
    res.set("Cache-Control", "no-cache").sendFile(path.join(site, "index.html"));
  });
}

app.get("/", (req, res) => {
  res.send("<h1>Welcome to XPlayVerse!!</h1>");
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api", authRoutes);

app.use("/api/users", userRouter);
app.use("/api/posts", postRouter);
app.use("/api/rooms", roomRouter);
app.use("/api/chats", chatRouter);
app.use("/api/squads", squadRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/games", gameRouter);
app.use("/api/ai", aiRoutes);
app.use("/api/paypal", paymentRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

// Every error ends here, so raw error objects never reach the client.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === "ValidationError") {
    // Our own messages come from the models. Anything else is a value of the wrong type.
    const errors = Object.values(err.errors);
    const ours = errors.find((e) => e.name === "ValidatorError");
    return res.status(400).json({ message: ours?.message ?? `Invalid value for ${errors[0].path ?? "a field"}` });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0];
    const names = { username: "Username", email: "Email", name: "Name" };
    return res.status(409).json({ message: `${names[field] ?? "This"} is already taken` });
  }
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    return res.status(400).json({ message: tooBig ? "The image must be 5 MB or smaller" : "Invalid upload" });
  }
  // body-parser errors have a type, and their message repeats part of the request
  if (err.type) return res.status(err.status).json({ message: "Invalid request body" });
  if (err.status) return res.status(err.status).json({ message: err.message });

  console.error(`${req.method} ${req.path}:`, err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});
