import mongoose from "mongoose";

const privateMessageSchema = new mongoose.Schema(
  {
    roomId: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    content: String,
  },
  { timestamps: true }
);

privateMessageSchema.index({ roomId: 1, _id: -1 });
privateMessageSchema.index({ sender: 1 });
privateMessageSchema.index({ receiver: 1 });

export default mongoose.model("PrivateMessage", privateMessageSchema);
