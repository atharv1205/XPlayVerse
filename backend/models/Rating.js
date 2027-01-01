import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema({
  squad: { type: mongoose.Schema.Types.ObjectId, ref: "Squad", required: true },
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  showedUp: { type: Boolean, required: true },
  playAgain: { type: Boolean, required: true },
});

ratingSchema.index({ squad: 1, from: 1, to: 1 }, { unique: true });
ratingSchema.index({ to: 1 });

export default mongoose.model("Rating", ratingSchema);
