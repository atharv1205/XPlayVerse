import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import mongoose from "mongoose";
import { io } from "socket.io-client";
import { cookieOf, makeUser, squadBody, startApp } from "./helpers.js";
import Message from "../models/Message.js";
import PrivateMessage from "../models/PrivateMessage.js";
import Room from "../models/Rooms.js";
import Squad from "../models/Squad.js";

let base, call, stop, ana, ben, cat;
const open = [];

before(async () => {
  ({ base, call, stop } = await startApp("sockets"));
  [ana, ben, cat] = await Promise.all([makeUser(), makeUser(), makeUser()]);
  await Room.create({ name: "Lobby" });
});
afterEach(() => open.splice(0).forEach((socket) => socket.disconnect()));
after(() => stop());

const dial = (headers) => {
  const socket = io(base, { extraHeaders: headers, transports: ["websocket"], forceNew: true, reconnection: false });
  open.push(socket);
  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", reject);
  });
};
const connect = (user) => dial({ cookie: cookieOf(user) });

// Sends an event and waits for the named answer.
const ask = (socket, event, payload, answer, listener = socket) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${answer} after ${event}`)), 3000);
    listener.once(answer, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
    payload === undefined ? socket.emit(event) : socket.emit(event, payload);
  });

test("sockets without a login, or from another site, are refused", async () => {
  await assert.rejects(dial({}), /log in/);
  await assert.rejects(dial({ cookie: "token=nonsense" }), /log in/);
  await assert.rejects(dial({ cookie: cookieOf(ana), origin: "https://evil.test" }), /another site/);
});

test("the sender is always the signed-in person", async () => {
  const socket = await connect(ana);
  await ask(socket, "join_room", "Lobby", "previous_messages");
  const sent = { room: "Lobby", content: "  hi  ", userId: ben.id, author: "ben", time: "never" };
  const message = await ask(socket, "send_message", sent, "receive_message");
  assert.equal(message.userId._id, ana.id);
  assert.equal(message.content, "hi");
  assert.equal(message.room, "Lobby");
  assert.ok(!Number.isNaN(Date.parse(message.time)) && message.createdAt);
  assert.ok(!JSON.stringify(message).includes("@example.test"));

  const other = await connect(ben);
  const dm = await ask(socket, "send_private_message", { userId: ben.id, content: "yo", senderId: cat.id }, "receive_private_message", other);
  assert.equal(dm.sender._id, ana.id);
  assert.equal(dm.roomId, [ana.id, ben.id].sort().join("_"));
});

test("missing and strange payloads never crash the server or read other chats", async () => {
  await PrivateMessage.create({ roomId: `${ben.id}_${cat.id}`, sender: ben, receiver: cat, content: "secret" });
  const socket = await connect(ana);
  const strange = [undefined, null, 5, [], {}, { $ne: null }, { userId: { $ne: null }, content: "x" }, { roomId: { $ne: null } }, { room: { $ne: null }, content: "x" }];
  for (const event of ["join_room", "send_message", "join_private_chat", "send_private_message"]) {
    for (const payload of strange) {
      assert.equal(typeof (await ask(socket, event, payload, "chat_error")).message, "string");
    }
  }
  for (const payload of strange) socket.emit("leave_room", payload);
  assert.match((await ask(socket, "join_room", `user:${ben.id}`, "chat_error")).message, /cannot/);
  assert.match((await ask(socket, "send_message", { room: "Lobby", content: "x".repeat(1001) }, "chat_error")).message, /1000/);
  assert.equal((await call(ana, "GET", "/api/me")).status, 200);
});

test("squad chat is only for current members", async () => {
  const squad = await Squad.create({ ...squadBody(), host: ana, members: [ana, ben] });
  const room = `squad:${squad.id}`;
  const [host, member, stranger] = await Promise.all([connect(ana), connect(ben), connect(cat)]);
  await ask(stranger, "join_room", room, "chat_error");
  await ask(stranger, "send_message", { room, content: "let me in" }, "chat_error");
  await ask(host, "join_room", room, "previous_messages");
  await ask(member, "join_room", room, "previous_messages");

  const removed = ask(member, "leave_room", "nothing", "notify");
  await call(ana, "POST", `/api/squads/${squad.id}/remove`, { userId: ben.id });
  assert.equal((await removed).link, `/squads/${squad.id}`);

  let leaked = false;
  member.on("receive_message", () => (leaked = true));
  await ask(host, "send_message", { room, content: "private" }, "receive_message");
  await ask(member, "send_message", { room, content: "still here?" }, "chat_error");
  assert.equal(leaked, false);
});

test("joining tells the host and every open board", async () => {
  const squad = await Squad.create({ ...squadBody(), host: ana, members: [ana] });
  const [host, stranger] = await Promise.all([connect(ana), connect(cat)]);
  const notified = new Promise((resolve) => host.once("notify", resolve));
  const updated = new Promise((resolve) => stranger.once("squad_updated", resolve));
  await call(ben, "POST", `/api/squads/${squad.id}/join`);
  assert.match((await notified).text, /joined/);
  assert.equal((await updated)._id, squad.id);
});

test("history is the last 100, oldest first, with old messages readable", async () => {
  await Room.create({ name: "Old" });
  // Written before messages had timestamps, by someone who is gone.
  await Message.collection.insertMany(
    Array.from({ length: 101 }, (_, i) => ({ room: "Old", author: "x", userId: new mongoose.Types.ObjectId(), content: `m${i}`, time: "10:00:00 AM" }))
  );
  const { room, messages } = await ask(await connect(ana), "join_room", "Old", "previous_messages");
  assert.equal(room, "Old");
  assert.deepEqual([messages.length, messages[0].content, messages[99].content], [100, "m1", "m100"]);
  assert.equal(messages[0].userId, null);
  assert.equal(messages[0].time, "10:00:00 AM");
  assert.ok(messages[0].createdAt);
});

test("the chat list shows only your own conversations, newest first", async () => {
  await PrivateMessage.deleteMany({});
  const [me, gone] = await Promise.all([makeUser(), makeUser()]);
  const write = (from, to, content) =>
    PrivateMessage.create({ roomId: [from.id, to.id].sort().join("_"), sender: from, receiver: to, content });
  await write(me, ana, "first");
  await write(ana, ben, "not yours");
  await write(ben, me, "older");
  await write(me, gone, "bye");
  await write(me, ben, "newest");
  await gone.deleteOne();

  const res = await call(me, "GET", "/api/chats");
  assert.deepEqual(res.body.map((c) => [c.user._id, c.lastMessage.content, c.lastMessage.sender]), [
    [ben.id, "newest", me.id],
    [ana.id, "first", me.id],
  ]);
  assert.equal(res.body[0].roomId, [me.id, ben.id].sort().join("_"));
  assert.ok(!res.text.includes("not yours") && !res.text.includes("@example.test"));
  assert.equal((await call(null, "GET", "/api/chats")).status, 401);
});
