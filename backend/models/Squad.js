import mongoose from "mongoose";
import { PLATFORMS, PLAYSTYLES, REGIONS, SKILLS } from "../utils/options.js";
import { gameImage } from "./User.js";

const person = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

const squadSchema = new mongoose.Schema(
  {
    host: { ...person, required: true },
    game: {
      name: {
        type: String,
        trim: true,
        required: [true, "Pick a game"],
        maxlength: [100, "Game name is too long"],
      },
      image: gameImage,
    },
    title: {
      type: String,
      trim: true,
      required: [true, "Give your squad a title"],
      maxlength: [80, "Title can have at most 80 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Description can have at most 500 characters"],
    },
    region: {
      type: String,
      required: [true, "Pick a region"],
      enum: { values: REGIONS, message: "Pick a region from the list" },
    },
    platform: {
      type: String,
      required: [true, "Pick a platform"],
      enum: { values: PLATFORMS, message: "Pick a platform from the list" },
    },
    playstyle: {
      type: String,
      required: [true, "Pick a playstyle"],
      enum: { values: PLAYSTYLES, message: "Pick a playstyle from the list" },
    },
    skill: {
      type: String,
      default: "any",
      enum: { values: [...SKILLS, "any"], message: "Pick a skill level from the list" },
    },
    mic: { type: Boolean, default: false },
    size: {
      type: Number,
      required: [true, "Pick a squad size"],
      min: [2, "A squad needs at least 2 seats"],
      max: [10, "A squad can have at most 10 seats"],
      validate: { validator: Number.isInteger, message: "Squad size must be a whole number" },
    },
    members: [person],
    removed: [person],
    startsAt: { type: Date, required: [true, "Pick a start time"] },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    reminded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

squadSchema.index({ status: 1, startsAt: 1 });
squadSchema.index({ members: 1, startsAt: -1 });

export default mongoose.model("Squad", squadSchema);
