import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { makeUser, squadBody, startApp } from "./helpers.js";
import { findOrCreateGoogleUser } from "../config/passportGoogle.js";
import Post from "../models/Post.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";
import { otpStore } from "../utils/otpStore.js";

let call, stop, ana, ben;

before(async () => {
  ({ call, stop } = await startApp("users"));
  [ana, ben] = await Promise.all([
    makeUser({ email: "ana@example.test", password: await bcrypt.hash("correct horse", 4) }),
    makeUser(),
  ]);
});
after(() => stop());

const login = (body) => call(null, "POST", "/api/users/login", body);
const signup = (body) =>
  call(null, "POST", "/api/users/signup", { name: "New", username: "newbie", email: "new@example.test", password: "first pass", ...body });
const verify = (email, otp) => call(null, "POST", "/api/users/signup/verify-otp", { email, otp });

test("login works, and refuses objects and wrong passwords", async () => {
  const ok = await login({ email: " ANA@example.test", password: "correct horse" });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("set-cookie"), /token=.*HttpOnly/);
  assert.equal((await login({ email: { $ne: null }, password: "correct horse" })).status, 400);
  assert.equal((await login({ email: "ana@example.test", password: { $ne: null } })).status, 400);
  assert.equal((await login({ email: "ana@example.test", password: "nope" })).status, 401);
});

test("tokens in the URL are not accepted, the Bearer header is", async () => {
  const token = jwt.sign({ id: ana.id }, process.env.JWT_SECRET);
  assert.equal((await call(null, "GET", `/api/me?token=${token}`)).status, 401);
  assert.equal((await call(null, "GET", "/api/me", null, { authorization: `Bearer ${token}` })).status, 200);
});

test("only your own email is returned, never a password", async () => {
  const me = await call(ana, "GET", "/api/me");
  assert.equal(me.body.user.email, "ana@example.test");
  assert.ok(!me.text.includes("password"));
  for (const path of ["/api/users", "/api/users?search=player", `/api/users/${ana.id}`]) {
    const res = await call(ben, "GET", path);
    assert.equal(res.status, 200);
    assert.ok(!res.text.includes("@example.test") && !res.text.includes("password"), path);
  }
  const list = (await call(ben, "GET", "/api/users")).body;
  assert.ok(!list.some((u) => u._id === ben.id));
  assert.equal((await call(null, "GET", "/api/users")).status, 401);
});

test("nobody can edit or delete someone else", async () => {
  assert.equal((await call(ben, "PUT", `/api/users/${ana.id}`, { name: "Hacked" })).status, 403);
  assert.equal((await call(ben, "DELETE", `/api/users/${ana.id}`)).status, 403);
  assert.equal((await User.findById(ana.id)).name, ana.name);
  assert.equal((await call(ben, "PUT", "/api/users/nope", {})).status, 400);
});

test("an update takes only name, username and gamer", async () => {
  const res = await call(ben, "PUT", `/api/users/${ben.id}`, {
    name: "Ben",
    isVerified: true,
    email: "other@example.test",
    password: "x",
    googleId: "1",
    gamer: { region: "Asia", games: [{ name: "Dota 2", skill: "pro", image: "https://evil.test/x.png" }], admin: true },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Ben");
  assert.equal(res.body.isVerified, false);
  assert.equal(res.body.gamer.admin, undefined);
  assert.equal(res.body.gamer.games[0].image, null);
  const saved = await User.findById(ben.id);
  assert.equal(saved.email, ben.email);
  assert.equal(saved.password, ben.password);
  assert.equal(saved.googleId, undefined);
});

test("bad profile values get 400, a taken username 409", async () => {
  const put = (body) => call(ben, "PUT", `/api/users/${ben.id}`, body);
  for (const bad of [
    { name: "" },
    { username: { $ne: 1 } },
    { username: "x".repeat(31) },
    { gamer: "pro" },
    { gamer: ["pro"] },
    { gamer: { region: "Mars" } },
    { gamer: { timeZone: "Mars/Base" } },
    { gamer: { bio: "x".repeat(281) } },
    { gamer: { bio: { a: 1 } } },
    { gamer: { languages: ["a", "b", "c", "d", "e", "f"] } },
    { gamer: { availability: ["always"] } },
    { gamer: { games: [{ name: "Dota 2", skill: "legend" }] } },
    { gamer: { games: Array(13).fill({ name: "Dota 2", skill: "pro" }) } },
  ]) {
    const res = await put(bad);
    assert.equal(res.status, 400, `${JSON.stringify(bad)} ${res.text}`);
  }
  const taken = await put({ username: ana.username });
  assert.equal(taken.status, 409);
  assert.match(taken.body.message, /Username/);
});

test("signup: the code from the console creates the account", async () => {
  assert.equal((await signup({ email: "a@b.test,c@d.test" })).status, 400);
  assert.equal((await signup({ username: ana.username })).status, 409);
  assert.equal((await signup({ email: "ana@example.test" })).status, 409);

  assert.equal((await signup()).status, 200);
  const waiting = otpStore.get("new@example.test");
  assert.notEqual(waiting.data.password, "first pass");

  // Someone else cannot swap in their own password while the code is on its way.
  assert.equal((await signup({ password: "attacker" })).status, 409);
  const resend = await signup();
  assert.equal(resend.status, 429);
  assert.ok(Number(resend.headers.get("retry-after")) > 0);

  waiting.sentAt -= 31_000;
  assert.equal((await signup()).status, 200);
  const { otp } = otpStore.get("new@example.test");
  assert.equal((await verify("new@example.test", { $ne: null })).status, 400);
  assert.equal((await verify("New@example.test", otp)).status, 201);
  assert.equal((await verify("new@example.test", otp)).status, 400);
  assert.equal((await login({ email: "new@example.test", password: "first pass" })).status, 200);
});

test("signup: five wrong codes end it", async () => {
  await signup({ email: "guess@example.test", username: "guess" });
  const { otp } = otpStore.get("guess@example.test");
  for (let i = 0; i < 5; i++) assert.equal((await verify("guess@example.test", "000000")).status, 400);
  assert.equal((await verify("guess@example.test", otp)).status, 400);
  assert.equal(await User.exists({ username: "guess" }), null);
});

test("Google links only verified emails and keeps password login", async () => {
  const profile = (verified) => ({ id: "g-1", displayName: "Ana", emails: [{ value: "Ana@example.test", verified }] });
  assert.equal(await findOrCreateGoogleUser(profile(false)), null);
  assert.equal((await findOrCreateGoogleUser(profile(true))).id, ana.id);
  assert.equal((await login({ email: "ana@example.test", password: "correct horse" })).status, 200);

  await User.updateOne({ _id: ana._id }, { lastLogin: new Date(0) });
  await findOrCreateGoogleUser(profile(true));
  assert.ok((await User.findById(ana.id)).lastLogin > new Date(Date.now() - 60_000));

  const fresh = await findOrCreateGoogleUser({ id: "g-2", displayName: "Zed", emails: [{ value: "zed@example.test", verified: true }] });
  assert.equal(fresh.provider, "google");
  assert.equal((await login({ email: "zed@example.test", password: "anything" })).status, 400);
});

test("staying signed in counts as activity", async () => {
  await User.updateOne({ _id: ben._id }, { lastLogin: new Date(0) });
  await call(ben, "GET", "/api/me");
  assert.ok((await User.findById(ben.id)).lastLogin > new Date(Date.now() - 60_000));
});

test("deleting an account cleans up after it", async () => {
  const leaver = await makeUser();
  const own = await Post.create({ userId: leaver, caption: "mine" });
  const other = await Post.create({ userId: ana, caption: "hers", likes: [leaver, ben], comments: [{ userId: leaver, text: "hi" }, { userId: ben, text: "yo" }] });
  const hosted = await Squad.create({ ...squadBody(), host: leaver, members: [leaver, ben] });
  const joined = await Squad.create({ ...squadBody(), host: ana, members: [ana, leaver] });

  const res = await call(leaver, "DELETE", `/api/users/${leaver.id}`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("set-cookie"), /token=;/);
  assert.equal(await Post.exists({ _id: own._id }), null);
  const post = await Post.findById(other._id);
  assert.equal(post.likes.length, 1);
  assert.equal(post.comments.length, 1);
  assert.equal((await Squad.findById(hosted._id)).status, "closed");
  assert.equal((await Squad.findById(joined._id)).members.length, 1);
  assert.equal((await call(leaver, "GET", "/api/me")).status, 401);
});
