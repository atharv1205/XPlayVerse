import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { makeUser, squadBody, startApp } from "./helpers.js";
import Squad from "../models/Squad.js";
import User from "../models/User.js";

let call, stop, host, ana, ben;

before(async () => {
  ({ call, stop } = await startApp("squads"));
  [host, ana, ben] = await Promise.all([makeUser(), makeUser(), makeUser()]);
});
after(() => stop());

const post = async (fields, as = host) => (await call(as, "POST", "/api/squads", squadBody(fields))).body;
const act = (as, squad, action, body) => call(as, "POST", `/api/squads/${squad._id}/${action}`, body);
const started = (members, fields) =>
  Squad.create({ ...squadBody(), host: members[0], members, startsAt: new Date(Date.now() - 60 * 60 * 1000), ...fields });

test("creating a squad seats the host and ignores fields that are not theirs to set", async () => {
  const res = await call(host, "POST", "/api/squads", squadBody({ host: ana.id, members: [ana.id, ben.id], status: "closed" }));
  assert.equal(res.status, 201);
  assert.equal(res.body.host._id, host.id);
  assert.deepEqual(res.body.members.map((m) => m._id), [host.id]);
  assert.equal(res.body.status, "open");
  assert.equal(res.body.skill, "any");
  assert.equal(res.body.match, null);
  assert.deepEqual(res.body.host.stats, { squadsPlayed: 0, showUpRate: null, playAgain: 0 });
  assert.equal("removed" in res.body, false);
  assert.ok(!res.text.includes("@example.test"));
});

test("bad squad fields get 400 with a message", async () => {
  for (const bad of [
    { game: undefined },
    { game: "Valorant" },
    { title: "x".repeat(81) },
    { title: { $gt: "" } },
    { region: "Mars" },
    { platform: undefined },
    { skill: "godlike" },
    { size: 1 },
    { size: 11 },
    { size: 2.5 },
    { mic: "maybe" },
    { startsAt: "soon" },
    { startsAt: new Date(Date.now() - 60 * 60 * 1000) },
    { startsAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) },
  ]) {
    const res = await call(host, "POST", "/api/squads", squadBody(bad));
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.equal(typeof res.body.message, "string");
  }
});

test("a squad page and the options are public, the board is not", async () => {
  const squad = await post();
  const page = await call(null, "GET", `/api/squads/${squad._id}`);
  assert.equal(page.status, 200);
  assert.equal(page.body.match, null);
  assert.equal((await call(null, "GET", "/api/squads/options")).body.regions.length, 8);
  assert.equal((await call(null, "GET", "/api/squads")).status, 401);
  assert.equal((await call(null, "GET", "/api/squads/not-an-id")).status, 400);
  assert.equal((await call(null, "GET", `/api/squads/${ana.id}`)).status, 404);
});

test("only one of many parallel joins gets the last seat", async () => {
  const squad = await post({ size: 2 });
  const players = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
  const results = await Promise.all(players.map((player) => act(player, squad, "join")));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 7);
  const now = (await call(host, "GET", `/api/squads/${squad._id}`)).body;
  assert.equal(now.members.length, 2);
  assert.equal(now.isFull, true);
});

test("joining twice, even at the same moment, takes one seat", async () => {
  const squad = await post();
  const results = await Promise.all([act(ana, squad, "join"), act(ana, squad, "join")]);
  assert.deepEqual(results.map((r) => r.status), [200, 200]);
  assert.equal((await act(ana, squad, "join")).body.members.length, 2);
});

test("a removed player cannot rejoin, someone who left can", async () => {
  const squad = await post();
  await act(ana, squad, "join");
  assert.equal((await act(ana, squad, "remove", { userId: host.id })).status, 403);
  assert.equal((await act(host, squad, "remove", { userId: host.id })).status, 400);
  assert.equal((await act(host, squad, "remove", { userId: ana.id })).status, 200);
  const again = await act(ana, squad, "join");
  assert.equal(again.status, 409);
  assert.match(again.body.message, /removed/);

  await act(ben, squad, "join");
  assert.equal((await act(ben, squad, "leave")).body.members.length, 1);
  assert.equal((await act(ben, squad, "join")).status, 200);
});

test("nobody can leave after the start to dodge a rating", async () => {
  const squad = await started([host.id, ana.id]);
  assert.equal((await act(ana, squad, "leave")).status, 409);
  assert.equal((await Squad.findById(squad._id)).members.length, 2);
});

test("the host cannot remove a player after the start to silence a rating", async () => {
  const squad = await started([host.id, ana.id]);
  assert.equal((await act(host, squad, "remove", { userId: ana.id })).status, 409);
  assert.equal((await Squad.findById(squad._id)).members.length, 2);
});

test("the host cannot leave, and only the host can close", async () => {
  const squad = await post();
  assert.equal((await act(host, squad, "leave")).status, 400);
  assert.equal((await act(ana, squad, "close")).status, 403);
  assert.equal((await act(host, squad, "close")).body.status, "closed");
  assert.equal((await act(ana, squad, "join")).status, 409);
});

test("a squad that is over cannot be joined and is not on the board", async () => {
  const old = await started([host], { startsAt: new Date(Date.now() - 7 * 60 * 60 * 1000), title: "Long gone" });
  assert.equal((await act(ana, old, "join")).status, 409);
  const board = (await call(ana, "GET", "/api/squads")).body;
  assert.ok(!board.some((s) => s.title === "Long gone"));
  const mine = (await call(host, "GET", "/api/squads?mine=1")).body;
  assert.equal(mine.find((s) => s.title === "Long gone").isOver, true);
});

test("the board puts the best match first and filters without running the text as a pattern", async () => {
  const gamer = await makeUser({ gamer: { region: "Africa", games: [{ name: "Dota 2", skill: "pro" }] } });
  await post({ title: "Later but better", game: { name: "Dota 2" }, skill: "pro", region: "Africa", startsAt: new Date(Date.now() + 5 * 60 * 60 * 1000) });
  const board = (await call(gamer, "GET", "/api/squads")).body;
  assert.equal(board[0].title, "Later but better");
  assert.equal(board[0].match.score, 75);
  const filtered = (await call(gamer, "GET", "/api/squads?game=dota&region=Africa")).body;
  assert.deepEqual(filtered.map((s) => s.title), ["Later but better"]);
  assert.deepEqual((await call(gamer, "GET", "/api/squads?game=.*")).body, []);
  assert.equal((await call(gamer, "GET", "/api/squads?region[$ne]=x")).body.length, 0);
});

test("rating rules", async () => {
  const good = { userId: ana.id, showedUp: true, playAgain: true };
  const future = await post();
  await act(ana, future, "join");
  assert.equal((await act(host, future, "ratings", good)).status, 400);

  const squad = await started([host, ana]);
  assert.equal((await act(ben, squad, "ratings", good)).status, 403);
  assert.equal((await act(host, squad, "ratings", { ...good, userId: host.id })).status, 400);
  assert.equal((await act(host, squad, "ratings", { ...good, userId: ben.id })).status, 400);
  assert.equal((await act(host, squad, "ratings", { ...good, showedUp: "yes" })).status, 400);
  assert.equal((await act(host, squad, "ratings", good)).status, 200);
  assert.equal((await act(host, squad, "ratings", { ...good, playAgain: false })).status, 200);

  const mine = await call(host, "GET", `/api/squads/${squad._id}/ratings`);
  assert.deepEqual(mine.body, [{ to: ana.id, showedUp: true, playAgain: false }]);
  assert.deepEqual((await call(ana, "GET", `/api/squads/${squad._id}/ratings`)).body, []);
  assert.equal((await call(ben, "GET", `/api/squads/${squad._id}/ratings`)).status, 403);
});

test("one angry rater cannot sink a record, a majority can", async () => {
  const [target, a, b, c] = await Promise.all([makeUser(), makeUser(), makeUser(), makeUser()]);
  const rate = (from, squad, showedUp) => act(from, squad, "ratings", { userId: target.id, showedUp, playAgain: showedUp });

  const first = await started([target, a, b]);
  await rate(a, first, true);
  await rate(b, first, false);
  const second = await started([target, a, b, c]);
  await rate(a, second, true);
  await rate(b, second, false);
  await rate(c, second, false);
  await started([target, a], { status: "closed" }); // called off: nobody rated it

  const { stats } = (await call(a, "GET", `/api/users/${target.id}`)).body;
  assert.deepEqual(stats, { squadsPlayed: 2, showUpRate: 50, playAgain: 2 });
});

test("a deleted member comes through as null and still holds the seat", async () => {
  const gone = await makeUser();
  const squad = await post({ size: 2 });
  await act(gone, squad, "join");
  await User.deleteOne({ _id: gone._id }); // as the nightly cron does
  const { body } = await call(host, "GET", `/api/squads/${squad._id}`);
  assert.equal(body.members[1], null);
  assert.equal(body.isFull, true);
});
