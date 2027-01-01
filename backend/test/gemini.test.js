import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { askGemini } from "../utils/gemini.js";

const realFetch = globalThis.fetch;
process.env.GEMINI_API_KEY = "test";
afterEach(() => { globalThis.fetch = realFetch; });

const answer = (text) => Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

test("a busy model is replaced by the lighter one", async () => {
  const asked = [];
  globalThis.fetch = async (url) => {
    asked.push(url);
    return asked.length === 1 ? new Response("", { status: 503 }) : answer('{"ok":true}');
  };
  assert.deepEqual(await askGemini("x", "y", { json: true }), { ok: true });
  assert.match(asked[1], /gemini-flash-lite-latest/);
});

test("it answers 503 when both models fail", async () => {
  globalThis.fetch = async () => new Response("", { status: 503 });
  await assert.rejects(askGemini("x", "y"), { status: 503 });
});
