import Notification from "../models/Notification.js";

// Stores one notification per person and shows it right away to those who are online.
// It never throws: a join must not fail because its notification did.
export const notify = async (io, userIds, text, link) => {
  try {
    const saved = await Notification.insertMany(userIds.map((user) => ({ user, text, link })));
    for (const { _id, user, read, createdAt } of saved) {
      io.to(`user:${user}`).emit("notify", { _id, text, link, read, createdAt });
    }
  } catch (err) {
    console.error("Could not save notifications:", err.message);
  }
};
