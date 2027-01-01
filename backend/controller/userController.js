import bcrypt from "bcryptjs";
import crypto from "crypto";
import Post from "../models/Post.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { canSendEmail, sendOTPEmail } from "../utils/mailer.js";
import { clearExpiredOtps, otpStore } from "../utils/otpStore.js";
import { PUBLIC_FIELDS, ownUser, publicUser } from "../utils/publicUser.js";
import { endSession, startSession } from "../utils/session.js";
import { overCutoff } from "../utils/squadShape.js";
import { getStats } from "../utils/stats.js";
import Notification from "../models/Notification.js";
import { notifyClosed } from "./squadController.js";

const OTP_LIFETIME = 5 * 60 * 1000;
const RESEND_WAIT = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const isText = (value) => typeof value === "string" && value.trim() !== "";
const cleanEmail = (email) => email.trim().toLowerCase();
// Exactly one plain address: no commas, spaces or brackets that a mailer could read as a list.
const isEmail = (email) => email.length <= 254 && /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\]+$/.test(email);

const isSelf = (req) => req.user._id.equals(req.params.id);

export const LOGIN = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!isText(email) || !isText(password)) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: cleanEmail(email) });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.password) {
      return res.status(400).json({ message: "This account is registered with Google. Please login using Google." });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    await User.updateOne({ _id: user._id }, { lastLogin: new Date() });
    startSession(res, user);

    return res.status(200).json({ message: "Login successful", userId: user._id });
  } catch (err) {
    next(err);
  }
};

export const LOGOUT = (req, res) => {
  endSession(res);
  return res.json({ message: "Logged out successfully!" });
};

export const GET = async (req, res, next) => {
  try {
    const filter = { _id: { $ne: req.user._id } };
    if (isText(req.query.search)) {
      const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [{ username: search }, { name: search }];
    }

    const users = await User.find(filter).select(PUBLIC_FIELDS).sort({ username: 1 }).limit(30);
    return res.json(users.map(publicUser));
  } catch (err) {
    next(err);
  }
};

export const GETBYID = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found!" });
    }

    const stats = await getStats([user._id]);
    return res.json({
      ...publicUser(user),
      gamer: user.gamer ?? null,
      createdAt: user.createdAt,
      stats: stats.get(user.id),
    });
  } catch (err) {
    next(err);
  }
};

export const UPDATE = async (req, res, next) => {
  try {
    if (!isSelf(req)) {
      return res.status(403).json({ message: "You can only edit your own profile" });
    }

    const { user } = req;
    for (const field of ["name", "username"]) {
      if (req.body[field] === undefined) continue;
      if (!isText(req.body[field])) {
        return res.status(400).json({ message: `Please enter a ${field}` });
      }
      user[field] = req.body[field];
    }
    if (req.body.gamer !== undefined) user.gamer = req.body.gamer ?? undefined;

    await user.save();
    return res.json(ownUser(user));
  } catch (err) {
    next(err);
  }
};

export const DELETE = async (req, res, next) => {
  try {
    if (!isSelf(req)) {
      return res.status(403).json({ message: "You can only delete your own account" });
    }

    const me = req.user._id;
    const io = req.app.get("io");

    // Squads that are over stay as they are: they are part of the other players' history.
    const squads = await Squad.find({ members: me, startsAt: { $gt: overCutoff() } });
    for (const squad of squads) {
      if (squad.host.equals(me)) {
        await Squad.updateOne({ _id: squad._id }, { status: "closed" });
        if (squad.status === "open") await notifyClosed(req, squad);
      } else {
        await Squad.updateOne({ _id: squad._id }, { $pull: { members: me } });
      }
    }

    await Post.deleteMany({ userId: me });
    await Post.updateMany(
      { $or: [{ likes: me }, { "comments.userId": me }] },
      { $pull: { likes: me, comments: { userId: me } } }
    );
    await Notification.deleteMany({ user: me });
    await User.deleteOne({ _id: me });

    for (const squad of squads) io.emit("squad_updated", { _id: squad._id });
    io.in(`user:${me}`).disconnectSockets(true);
    endSession(res);
    return res.status(200).json({ message: "User deleted successfully!" });
  } catch (err) {
    next(err);
  }
};

export const SEND_SIGNUP_OTP = async (req, res, next) => {
  try {
    const { name, username, password } = req.body;
    if (![name, username, req.body.email, password].every(isText)) {
      return res.status(400).json({ message: "All fields are required!" });
    }

    const email = cleanEmail(req.body.email);
    if (!isEmail(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (!canSendEmail()) {
      return res.status(503).json({ message: "Signup by email is not available right now" });
    }

    const details = { name: name.trim(), username: username.trim(), email };
    await new User({ ...details, password }).validate();

    const existingUser = await User.findOne({ email });
    if (existingUser && !existingUser.password) {
      return res.status(409).json({
        message: "This email is registered via Google. Please login using Google."
      });
    }
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered!" });
    }
    if (await User.exists({ username: details.username })) {
      return res.status(409).json({ message: "Username is already taken" });
    }

    // A waiting signup can be resent but never replaced with other details. Otherwise someone could
    // swap in their own password and the owner's code would confirm it.
    clearExpiredOtps();
    const waiting = otpStore.get(email);
    if (waiting) {
      const same =
        waiting.data.name === details.name &&
        waiting.data.username === details.username &&
        (await bcrypt.compare(password, waiting.data.password));
      if (!same) {
        return res.status(409).json({
          message: "A signup for this email is already waiting for its code. Try again in 5 minutes."
        });
      }
      const wait = Math.ceil((waiting.sentAt + RESEND_WAIT - Date.now()) / 1000);
      if (wait > 0) {
        res.set("Retry-After", String(wait));
        return res.status(429).json({ message: `Please wait ${wait} seconds before asking for a new code` });
      }
    }

    const profilePicture = (await uploadImage(req.file)) ?? waiting?.data.profilePicture ?? "";
    const hashedPassword = waiting?.data.password ?? (await bcrypt.hash(password, 10));

    // Another request for this email may have finished while this one was hashing or uploading.
    if (otpStore.get(email) !== waiting) {
      return res.status(409).json({ message: "A signup for this email is already waiting for its code" });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const record = {
      otp,
      data: { ...details, password: hashedPassword, profilePicture },
      attempts: 0,
      sentAt: Date.now(),
      expiresAt: Date.now() + OTP_LIFETIME
    };
    otpStore.set(email, record);

    try {
      await sendOTPEmail(email, otp);
    } catch (err) {
      console.error("SEND OTP ERROR:", err.message);
      if (otpStore.get(email) === record) otpStore.delete(email);
      return res.status(502).json({ message: "Failed to send OTP" });
    }

    return res.status(200).json({ message: "OTP sent successfully to your email" });
  } catch (err) {
    next(err);
  }
};

export const VERIFY_SIGNUP_OTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!isText(email) || !isText(otp)) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    clearExpiredOtps();
    const key = cleanEmail(email);
    const record = otpStore.get(key);
    if (!record) {
      return res.status(400).json({ message: "OTP not found or expired" });
    }

    if (record.otp !== otp.trim()) {
      record.attempts += 1;
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        otpStore.delete(key);
        return res.status(400).json({ message: "Too many wrong codes. Please sign up again" });
      }
      return res.status(400).json({ message: "Invalid OTP" });
    }

    otpStore.delete(key);
    await User.create({ ...record.data, provider: "local" });

    return res.status(201).json({ message: "User registered successfully!" });
  } catch (err) {
    next(err);
  }
};
