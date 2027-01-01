import Notification from "../models/Notification.js";

export const listNotifications = async (req, res, next) => {
  try {
    const user = req.user._id;
    const [items, unread] = await Promise.all([
      Notification.find({ user }).sort({ _id: -1 }).limit(30).select("text link read createdAt").lean(),
      Notification.countDocuments({ user, read: false }),
    ]);
    res.json({ items, unread });
  } catch (err) {
    next(err);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ message: "Marked as read" });
  } catch (err) {
    next(err);
  }
};
