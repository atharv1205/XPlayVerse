import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startApp } from "./helpers.js";

let call, stop;
before(async () => ({ call, stop } = await startApp("health")));
after(() => stop());

test("the health check is open to everyone", async () => {
  const res = await call(null, "GET", "/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});
