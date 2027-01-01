import mongoose from "mongoose";
import { AVAILABILITY, PLATFORMS, PLAYSTYLES, REGIONS, SKILLS, isTimeZone } from "../utils/options.js";

const { Schema } = mongoose;

// Only RAWG covers are kept, so nobody can make other people's browsers load a link of their own.
export const gameImage = {
  type: String,
  default: null,
  set: (url) => (typeof url === "string" && url.startsWith("https://media.rawg.io/") ? url : null),
};

const atMost = (max, message) => ({ validator: (list) => list.length <= max, message });

const gamerSchema = new Schema(
  {
    bio: { type: String, trim: true, maxlength: [280, "Bio can have at most 280 characters"] },
    region: { type: String, enum: { values: REGIONS, message: "Pick a region from the list" } },
    timeZone: { type: String, validate: { validator: isTimeZone, message: "Unknown time zone" } },
    languages: {
      type: [{ type: String, trim: true, maxlength: [30, "Language name is too long"] }],
      validate: atMost(5, "Add at most 5 languages"),
    },
    platforms: {
      type: [{ type: String, enum: { values: PLATFORMS, message: "Pick platforms from the list" } }],
      validate: atMost(PLATFORMS.length, "Too many platforms"),
    },
    playstyle: { type: String, enum: { values: PLAYSTYLES, message: "Pick a playstyle from the list" } },
    mic: { type: Boolean, default: false },
    availability: {
      type: [{ type: String, enum: { values: AVAILABILITY, message: "Pick availability from the list" } }],
      validate: atMost(AVAILABILITY.length, "Too many availability values"),
    },
    games: {
      type: [
        {
          _id: false,
          name: {
            type: String,
            trim: true,
            required: [true, "Every game needs a name"],
            maxlength: [100, "Game name is too long"],
          },
          image: gameImage,
          skill: {
            type: String,
            required: [true, "Pick a skill level for every game"],
            enum: { values: SKILLS, message: "Pick a skill level from the list" },
          },
        },
      ],
      validate: atMost(12, "Add at most 12 games"),
    },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [50, "Name can have at most 50 characters"],
    },

    username: {
      type: String,
      trim: true,
      maxlength: [30, "Username can have at most 30 characters"],
      unique: true,
      sparse: true,
      required: function () {
        return !this.googleId;
      },
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
    },

    gamer: gamerSchema,

    games: {
      type: [String],
      default: [],
    },

    achievements: {
      type: [String],
      default: [],
    },

    highScore: {
      type: Number,
      default: 0,
    },

    profilePicture: {
      type: String,
      default: "",
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    provider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    lastLogin: {
      type: Date,
      default: Date.now,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("User", userSchema);
