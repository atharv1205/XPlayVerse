// Posts, rooms, games, AI, payments and the rules that hold for every route.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { makeUser, squadBody, startApp } from "./helpers.js";
import { cleanParsedSquad } from "../controller/aiController.js";
import { isOwnOrder, isPaid } from "../controller/paymentController.js";
import Post from "../models/Post.js";
import User from "../models/User.js";

let call, stop, ana, ben;

before(async () => {
  ({ call, stop } = await startApp("content"));
  [ana, ben] = await Promise.all([makeUser({ gamer: { timeZone: "Asia/Kolkata" } }), makeUser()]);
});
after(() => stop());

const form = (fields) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
};
const publish = (as, fields) => call(as, "POST", "/api/posts", form(fields));

// Answers requests to one outside service, and lets the test's own requests through.
const fakeService = (t, host, answer) => {
  const real = globalThis.fetch;
  const calls = [];
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (new URL(url).hostname !== host) return real(url, options);
    calls.push({ url: String(url), options });
    return Promise.resolve(answer());
  });
  return calls;
};

test("the author of a post is the session, not the body", async () => {
  const res = await publish(ana, { caption: "hello", userId: ben.id });
  assert.equal(res.status, 201);
  assert.equal(res.body.userId._id, ana.id);
  assert.equal(res.body.squad, null);
  assert.equal((await publish(null, { caption: "hello" })).status, 401);
  assert.equal((await publish(ana, { caption: " " })).status, 400);
});

test("a post can carry a squad card", async () => {
  const squad = (await call(ana, "POST", "/api/squads", squadBody())).body;
  const res = await publish(ana, { caption: "join us", squadId: squad._id });
  assert.equal(res.body.squad._id, squad._id);
  assert.equal(res.body.squad.members[0]._id, ana.id);
  assert.equal("removed" in res.body.squad, false);
  assert.equal((await publish(ana, { caption: "x", squadId: "nope" })).status, 400);
  assert.equal((await publish(ana, { caption: "x", squadId: ben.id })).status, 404);
});

test("only images up to 5 MB are accepted", async () => {
  const text = await publish(ana, { caption: "x", image: new Blob(["hi"], { type: "text/plain" }) });
  assert.equal(text.status, 400);
  assert.match(text.body.message, /images/);
  const big = await publish(ana, { caption: "x", image: new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: "image/png" }) });
  assert.equal(big.status, 400);
  assert.match(big.body.message, /5 MB/);
  const ok = await publish(ana, { caption: "x", image: new Blob(["hi"], { type: "image/png" }) });
  assert.equal(ok.status, 503); // Cloudinary is not set up in tests
});

test("posts can only be deleted by their author", async () => {
  const { _id } = (await publish(ana, { caption: "mine" })).body;
  assert.equal((await call(ben, "DELETE", `/api/posts/${_id}`)).status, 403);
  assert.equal((await call(ana, "DELETE", `/api/posts/${_id}`)).status, 200);
  assert.equal((await call(ana, "DELETE", `/api/posts/${_id}`)).status, 404);
  assert.equal((await call(ana, "DELETE", "/api/posts/nope")).status, 400);
});

test("likes toggle and comments come back with their people", async () => {
  const { _id } = (await publish(ana, { caption: "like me" })).body;
  const comment = await call(ben, "POST", `/api/posts/${_id}/comment`, { text: " nice " });
  assert.equal(comment.body.comments[0].text, "nice");
  assert.equal(comment.body.comments[0].userId.username, ben.username);
  const liked = await call(ben, "POST", `/api/posts/${_id}/like`);
  assert.deepEqual(liked.body.likes, [ben.id]);
  assert.equal(liked.body.comments[0].userId.username, ben.username);
  assert.deepEqual((await call(ben, "POST", `/api/posts/${_id}/like`)).body.likes, []);
  assert.equal((await call(ben, "POST", `/api/posts/${_id}/comment`, { text: 5 })).status, 400);
});

test("the feed is paged, and a deleted author is null", async () => {
  const gone = await makeUser();
  const start = Date.now() + 1000;
  await Post.insertMany(Array.from({ length: 21 }, (_, i) => ({ userId: gone, caption: `p${i}`, createdAt: new Date(start + i) })));
  await User.deleteOne({ _id: gone._id });
  const first = (await call(ana, "GET", "/api/posts")).body;
  assert.equal(first.length, 20);
  assert.equal(first[0].caption, "p20");
  assert.equal(first[0].userId, null);
  const next = (await call(ana, "GET", `/api/posts?before=${first.at(-1).createdAt}`)).body;
  assert.equal(next[0].caption, "p0");
  assert.equal((await call(ana, "GET", "/api/posts?before=yesterday")).status, 400);
});

test("rooms: no squad names, no long names, no doubles", async () => {
  const make = (name) => call(ana, "POST", "/api/rooms", { name });
  assert.equal((await make("Lobby")).status, 201);
  assert.equal((await make("Lobby")).status, 409);
  assert.equal((await make("Squad:123")).status, 400);
  assert.equal((await make("x".repeat(51))).status, 400);
  assert.equal((await make({ $ne: 1 })).status, 400);
  assert.equal((await call(null, "GET", "/api/rooms")).status, 401);
});

test("changes sent from another site are refused", async () => {
  const from = (origin) => call(ana, "POST", "/api/rooms", { name: `From ${origin.length}` }, { origin });
  assert.equal((await from("https://evil.test")).status, 403);
  assert.equal((await from(process.env.FRONTEND_URL)).status, 201);
});

test("errors are always a message", async () => {
  const broken = await call(ana, "POST", "/api/rooms", null, { "content-type": "application/json" });
  assert.equal(broken.status, 400);
  const missing = await call(null, "GET", "/api/nothing");
  assert.equal(missing.status, 404);
  assert.equal(typeof missing.body.message, "string");
});

test("games: built-in list without a key, RAWG with one, old answers when RAWG fails", async (t) => {
  const builtIn = (await call(null, "GET", "/api/games/trending")).body;
  assert.equal(builtIn.source, "fallback");
  assert.equal(builtIn.games.length, 24);
  assert.deepEqual((await call(null, "GET", "/api/games/search?q=ROCKET")).body.games.map((g) => g.name), ["Rocket League"]);
  assert.equal((await call(null, "GET", "/api/games/search")).status, 400);

  process.env.RAWG_KEY = "test-key";
  t.after(() => (process.env.RAWG_KEY = ""));
  let up = true;
  const calls = fakeService(t, "api.rawg.io", () =>
    up ? Response.json({ results: [{ id: 1, name: "A&B", extra: true }] }) : new Response("", { status: 500 })
  );
  const search = () => call(null, "GET", `/api/games/search?q=${encodeURIComponent("a&key=stolen")}`);
  const game = { id: 1, name: "A&B", background_image: null, rating: null, released: null, genres: [] };
  assert.deepEqual((await search()).body, { games: [game], source: "rawg" });
  assert.equal(new URL(calls[0].url).searchParams.get("search"), "a&key=stolen");
  await search();
  assert.equal(calls.length, 1);

  up = false;
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 11 * 60 * 1000 });
  assert.deepEqual((await search()).body, { games: [game], source: "rawg" });
  assert.equal(calls.length, 2);
});

test("AI: 503 without a key, key in a header, user text apart from the instructions", async (t) => {
  const ask = (text) => call(ana, "POST", "/api/ai/parse-squad", { text });
  assert.equal((await ask("valorant at 9")).status, 503);
  assert.equal((await ask("")).status, 400);
  assert.equal((await ask("x".repeat(501))).status, 400);
  assert.equal((await call(null, "POST", "/api/ai/parse-squad", { text: "x" })).status, 401);

  process.env.GEMINI_API_KEY = "test-key";
  t.after(() => (process.env.GEMINI_API_KEY = ""));
  let text = JSON.stringify({ game: "Valorant", region: "Mars", size: 4 });
  const calls = fakeService(t, "generativelanguage.googleapis.com", () =>
    Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  );
  const res = await ask("need 3 for valorant");
  assert.equal(res.status, 200);
  assert.equal(res.body.game, "Valorant");
  assert.equal(res.body.region, null);
  assert.equal(res.body.size, 4);

  const { url, options } = calls[0];
  const sent = JSON.parse(options.body);
  assert.ok(url.includes("/gemini-flash-latest:") && !url.includes("test-key"));
  assert.equal(options.headers["x-goog-api-key"], "test-key");
  assert.equal(sent.contents[0].parts[0].text, "need 3 for valorant");
  assert.match(sent.systemInstruction.parts[0].text, /Asia\/Kolkata/);

  text = "not json";
  assert.equal((await ask("again")).status, 503);
  text = '["ok", 5, "sure"]';
  assert.deepEqual((await call(ana, "POST", "/api/ai/smart-reply", { message: "gg?" })).body, ["ok", "sure"]);
});

test("parsed squads keep only valid values", () => {
  const soon = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const good = { game: "Dota 2", title: "Go", region: "Asia", platform: "PC", playstyle: "casual", skill: "any", mic: false, size: 5, startsAt: soon };
  assert.deepEqual(cleanParsedSquad(good), good);
  const empty = Object.fromEntries(Object.keys(good).map((key) => [key, null]));
  assert.deepEqual(cleanParsedSquad("nonsense"), empty);
  assert.deepEqual(
    cleanParsedSquad({ game: 5, title: " ", region: "asia", platform: {}, playstyle: [], skill: "god", mic: "yes", size: 11, startsAt: soon.slice(0, 19) }),
    empty
  );
  assert.equal(cleanParsedSquad({ startsAt: "2020-01-01T10:00:00Z" }).startsAt, null);
});

test("payments count only when they are ours, complete and the right amount", async () => {
  const order = ({ custom_id = "me", value = "1.00", currency_code = "USD", status = "COMPLETED" } = {}) => ({
    status: "COMPLETED",
    purchase_units: [{ custom_id, amount: { value, currency_code }, payments: { captures: [{ status, amount: { value, currency_code } }] } }],
  });
  assert.ok(isOwnOrder(order(), "me") && isPaid(order()));
  assert.equal(isOwnOrder(order({ custom_id: "someone" }), "me"), false);
  assert.equal(isOwnOrder(order({ value: "0.01" }), "me"), false);
  assert.equal(isOwnOrder(order({ currency_code: "JPY" }), "me"), false);
  assert.equal(isPaid(order({ status: "PENDING" })), false);
  assert.equal(isPaid({ status: "APPROVED", purchase_units: [{}] }), false);
  assert.equal((await call(ana, "POST", "/api/paypal/create-order")).status, 503);
  assert.equal((await call(null, "GET", "/api/auth/google")).status, 503);
});
