import mongoose from "mongoose";

// Used with router.param, so a malformed id answers 400 before any controller runs.
export const validateId = (req, res, next, id) =>
  mongoose.isObjectIdOrHexString(id) ? next() : res.status(400).json({ message: "Invalid id" });
