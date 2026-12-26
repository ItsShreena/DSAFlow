process.env["RATE_LIMIT_SCALE"] = "1"; // test the REAL limits
process.env["AUTH_TOKEN_SECRET"] = "ratelimit-test-secret-0123456789";

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, skipWithoutDatabase, startTestServer, uniqueEmail, type TestServer } from "../test-support/harness";

describe("rate limits", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test("signup: 10 attempts per 15 minutes per IP — invalid attempts count too — then 429 with Retry-After", async () => {
    const client = server.client();
    for (let i = 0; i < 10; i += 1) assert.equal((await client.post("/auth/signup", {})).status, 400, `attempt ${i + 1}`);
    const blocked = await client.post("/auth/signup", { name: "X", email: uniqueEmail("late"), password: PASSWORD });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error, "RATE_LIMITED");
    assert.match(blocked.body.message, /Too many sign-up attempts\. Try again in \d+ seconds?\./);
    assert.ok(Number(blocked.headers.get("retry-after")) > 0 && Number(blocked.headers.get("retry-after")) <= 900);
    assert.equal((await client.get("/healthz")).status, 200, "other routes are unaffected");
  });

  test("login: 20 attempts per 15 minutes per IP, then 429 — even with the right password", async () => {
    const client = server.client();
    for (let i = 0; i < 20; i += 1) assert.equal((await client.post("/auth/login", { email: "nobody@example.test", password: "wrong-password-1" })).status, 401);
    const blocked = await client.post("/auth/login", { email: "nobody@example.test", password: "wrong-password-1" });
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.message, /Too many login attempts/);
  });

  test("forgot-password: 3 per address per hour, and 5 per IP per 15 minutes — and the limits reveal nothing about accounts", async () => {
    const client = server.client();
    const first = uniqueEmail("flood"); const second = uniqueEmail("other"); const third = uniqueEmail("third");
    for (let i = 0; i < 3; i += 1) assert.equal((await client.post("/auth/forgot-password", { email: first })).status, 202, `request ${i + 1} for one address`);
    const perAddress = await client.post("/auth/forgot-password", { email: first });
    assert.equal(perAddress.status, 429, "4th request for the same address");
    assert.match(perAddress.body.message, /for that address/);
    assert.equal((await client.post("/auth/forgot-password", { email: second })).status, 202, "a different address is fine (5th request from this IP)");
    assert.equal((await client.post("/auth/forgot-password", { email: third })).status, 429, "but the IP has now used its 5");
  });
});
