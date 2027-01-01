import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { makeUser, squadBody, startApp } from "./helpers.js";
import Notification from "../models/Notification.js";
import Squad from "../models/Squad.js";
import { sendReminders } from "../utils/sendReminders.js";

const MINUTE = 60 * 1000;
let call, stop, host, ana, io;

before(async () => {
  ({ call, stop } = await startApp("notifications"));
  ({ io } = await import("../app.js"));
  [host, ana] = await Promise.all([makeUser(), makeUser()]);
});
beforeEach(() => Promise.all([Notification.deleteMany(), Squad.deleteMany()]));
after(() => stop());

const list = async (user) => (await call(user, "GET", "/api/notifications")).body;
const squadIn = (minutes, fields) =>
  Squad.create({ ...squadBody(), host: host._id, members: [host._id, ana._id], startsAt: new Date(Date.now() + minutes * MINUTE), ...fields });

test("a notification is kept for someone offline until they read it", async () => {
  const squad = (await call(host, "POST", "/api/squads", squadBody())).body;
  await call(ana, "POST", `/api/squads/${squad._id}/join`);

  const { items, unread } = await list(host);
  assert.equal(unread, 1);
  assert.match(items[0].text, /joined/);
  assert.equal(items[0].link, `/squads/${squad._id}`);
  assert.equal("user" in items[0], false);

  // Someone else marking theirs as read changes nothing here.
  await call(ana, "POST", "/api/notifications/read");
  assert.equal((await list(host)).unread, 1);
  await call(host, "POST", "/api/notifications/read");
  const after = await list(host);
  assert.equal(after.unread, 0);
  assert.equal(after.items[0].read, true);

  await call(host, "POST", `/api/squads/${squad._id}/close`);
  assert.match((await list(ana)).items[0].text, /closed/);
  assert.equal((await call(null, "GET", "/api/notifications")).status, 401);
});

test("everyone in the squad is reminded once, even when two servers look at the same time", async () => {
  const squad = await squadIn(20);
  await Promise.all([sendReminders(io), sendReminders(io)]);
  await sendReminders(io);
  for (const user of [host, ana]) {
    const { items } = await list(user);
    assert.equal(items.length, 1);
    assert.match(items[0].text, /starts in 20 minutes$/);
    assert.equal(items[0].link, `/squads/${squad._id}`);
  }
});

test("no reminder when it is too early, too late or closed, or for a squad posted just before", async () => {
  await Promise.all([squadIn(45), squadIn(-1), squadIn(20, { status: "closed" })]);
  const soon = { startsAt: new Date(Date.now() + 10 * MINUTE) };
  assert.equal((await call(host, "POST", "/api/squads", squadBody(soon))).status, 201);
  await sendReminders(io);
  assert.equal((await list(host)).items.length, 0);
});
