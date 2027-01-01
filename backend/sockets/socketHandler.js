import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { getUserFromToken } from "../middleware/authMiddleware.js";
import { isOtherSite } from "../middleware/checkOrigin.js";
import Message from "../models/Message.js";
import PrivateMessage from "../models/PrivateMessage.js";
import Room from "../models/Rooms.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";
import { PUBLIC_FIELDS, publicUser } from "../utils/publicUser.js";

const MAX_LENGTH = 1000;
const HISTORY = 100;

// Old messages have no createdAt, but their id holds the time.
const shapeRoomMessage = (msg) => ({
  _id: msg._id,
  room: msg.room,
  content: msg.content,
  createdAt: msg.createdAt ?? msg._id.getTimestamp(),
  time: msg.time,
  userId: publicUser(msg.userId),
});

const shapePrivateMessage = (msg) => ({
  _id: msg._id,
  roomId: msg.roomId,
  content: msg.content,
  createdAt: msg.createdAt,
  time: msg.createdAt,
  sender: publicUser(msg.sender),
});

const canUseRoom = (room, userId) => {
  if (typeof room !== "string") return false;
  if (!room.startsWith("squad:")) return Room.exists({ name: room });

  const squadId = room.slice("squad:".length);
  return mongoose.isObjectIdOrHexString(squadId) && Squad.exists({ _id: squadId, members: userId });
};

const readContent = (content) => {
  const text = typeof content === "string" ? content.trim() : "";
  return text.length <= MAX_LENGTH ? text : "";
};

export const socketHandler = (io) => {
  io.use(async (socket, next) => {
    try {
      const { headers } = socket.handshake;
      if (isOtherSite(headers.origin)) return next(new Error("This request came from another site"));

      const req = { headers };
      cookieParser()(req, null, () => {});
      const user = await getUserFromToken(req.cookies.token);
      if (!user) return next(new Error("Please log in"));

      socket.userId = user.id;
      next();
    } catch (err) {
      console.error("Socket login error:", err.message);
      next(new Error("Something went wrong"));
    }
  });

  io.on("connection", (socket) => {
    const me = socket.userId;
    socket.join(`user:${me}`);

    const fail = (message) => socket.emit("chat_error", { message });

    // Payloads are untrusted and may be missing, so handlers read them only inside this try.
    const on = (event, handler) =>
      socket.on(event, async (payload) => {
        try {
          await handler(payload);
        } catch (err) {
          console.error(`Socket ${event} error:`, err.message);
          fail("Something went wrong");
        }
      });

    // Returns the other person's id and the shared room id, or null.
    const findPartner = async (userId) => {
      if (typeof userId !== "string" || !mongoose.isObjectIdOrHexString(userId)) return null;
      const partnerId = userId.toLowerCase();
      if (partnerId === me || !(await User.exists({ _id: partnerId }))) return null;
      return { partnerId, roomId: [me, partnerId].sort().join("_") };
    };

    on("join_room", async (room) => {
      if (!(await canUseRoom(room, me))) return fail("You cannot open this chat");

      // The prefix keeps chat rooms apart from the private "user:" rooms above.
      socket.join(`room:${room}`);
      const messages = await Message.find({ room })
        .sort({ _id: -1 })
        .limit(HISTORY)
        .populate("userId", PUBLIC_FIELDS);
      socket.emit("previous_messages", { room, messages: messages.reverse().map(shapeRoomMessage) });
    });

    on("leave_room", (room) => {
      if (typeof room === "string") socket.leave(`room:${room}`);
    });

    on("send_message", async (payload) => {
      const { room } = payload ?? {};
      const content = readContent(payload?.content);
      if (!content) return fail(`Messages need 1 to ${MAX_LENGTH} characters`);
      if (!(await canUseRoom(room, me))) return fail("You cannot write in this chat");

      const user = await User.findById(me).select(PUBLIC_FIELDS);
      if (!user) return fail("Please log in");

      const message = await Message.create({
        room,
        content,
        userId: me,
        author: user.username || user.name,
        time: new Date().toISOString(),
      });
      await message.populate("userId", PUBLIC_FIELDS);
      io.to(`room:${room}`).emit("receive_message", shapeRoomMessage(message));
    });

    on("join_private_chat", async (payload) => {
      const partner = await findPartner(payload?.userId);
      if (!partner) return fail("You cannot open this chat");

      const messages = await PrivateMessage.find({ roomId: partner.roomId })
        .sort({ _id: -1 })
        .limit(HISTORY)
        .populate("sender", PUBLIC_FIELDS);
      socket.emit("previous_private_messages", {
        roomId: partner.roomId,
        messages: messages.reverse().map(shapePrivateMessage),
      });
    });

    on("send_private_message", async (payload) => {
      const content = readContent(payload?.content);
      if (!content) return fail(`Messages need 1 to ${MAX_LENGTH} characters`);
      const partner = await findPartner(payload?.userId);
      if (!partner) return fail("You cannot write to this person");

      const message = await PrivateMessage.create({
        roomId: partner.roomId,
        sender: me,
        receiver: partner.partnerId,
        content,
      });
      await message.populate("sender", PUBLIC_FIELDS);
      io.to(`user:${me}`)
        .to(`user:${partner.partnerId}`)
        .emit("receive_private_message", shapePrivateMessage(message));
    });
  });
};
