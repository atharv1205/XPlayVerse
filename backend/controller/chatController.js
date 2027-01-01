import PrivateMessage from "../models/PrivateMessage.js";
import { publicUser } from "../utils/publicUser.js";

// The signed-in person's direct conversations, newest first.
export const listChats = async (req, res, next) => {
  try {
    const me = req.user._id;
    const chats = await PrivateMessage.aggregate([
      { $match: { $or: [{ sender: me }, { receiver: me }] } },
      { $sort: { _id: -1 } },
      { $group: { _id: "$roomId", last: { $first: "$$ROOT" } } },
      { $set: { partner: { $cond: [{ $eq: ["$last.sender", me] }, "$last.receiver", "$last.sender"] } } },
      { $lookup: { from: "users", localField: "partner", foreignField: "_id", as: "user" } },
      // No match means the other account was deleted, and $unwind drops that conversation.
      { $unwind: "$user" },
      { $sort: { "last._id": -1 } },
      { $limit: 50 },
    ]);

    res.json(
      chats.map(({ _id, last, user }) => ({
        user: publicUser(user),
        lastMessage: { content: last.content, createdAt: last.createdAt, sender: last.sender },
        roomId: _id,
      }))
    );
  } catch (err) {
    next(err);
  }
};
