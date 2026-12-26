// The app reads NODE_ENV / WEB_ORIGIN when it starts, so set them BEFORE it is imported.
process.env["NODE_ENV"] = "production";
delete process.env["WEB_ORIGIN"];
process.env["AUTH_TOKEN_SECRET"] = "security-test-secret-0123456789";

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, skipWithoutDatabase, startTestServer, uniqueEmail, type TestServer } from "../test-support/harness";

const EVIL = { origin: "https://evil.example" };

describe("production security (same-origin deployment: WEB_ORIGIN not set)", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test("every state-changing endpoint rejects a request from another site with 403, before doing any work", async () => {
    const client = server.client();
    const endpoints: Array<[string, string]> = [
      ["POST", "/auth/signup"], ["POST", "/auth/login"], ["POST", "/auth/logout"], ["PATCH", "/auth/profile"], ["POST", "/auth/change-password"],
      ["POST", "/auth/forgot-password"], ["POST", "/auth/reset-password"], ["POST", "/auth/verify-email"], ["POST", "/auth/resend-verification"],
      ["DELETE", "/auth/account"], ["POST", "/progress/runs"], ["POST", "/ai/assist"],
    ];
    for (const [method, path] of endpoints) {
      const response = await client.request(method, path, {}, EVIL);
      assert.equal(response.status, 403, `${method} ${path}`);
      assert.equal(response.body.error, "FORBIDDEN_ORIGIN", `${method} ${path}`);
    }
  });

  test("a cross-site signup cannot create an account (the forged request has no effect)", async () => {
    const email = uniqueEmail("forged");
    const forged = await server.client().post("/auth/signup", { name: "Forged", email, password: PASSWORD }, EVIL);
    assert.equal(forged.status, 403);
    assert.equal((await server.client().post("/auth/login", { email, password: PASSWORD })).status, 401, "no such account exists");
  });

  test("hostile Origin values are blocked: another site, 'null', garbage, and look-alikes of our own host", async () => {
    const own = new URL(server.baseUrl).host;
    for (const origin of ["https://evil.example", "null", "not a url", `http://${own}.evil.example`, `http://evil.${own}`]) {
      assert.equal((await server.client().post("/auth/login", {}, { origin })).status, 403, origin);
    }
  });

  test("legitimate traffic still works: same-origin browser requests and requests with no Origin header", async () => {
    assert.equal((await server.client().post("/auth/login", { email: "x@example.test", password: "wrong-password-1" }, { origin: server.baseUrl })).status, 401);
    assert.equal((await server.client().post("/auth/login", { email: "x@example.test", password: "wrong-password-1" })).status, 401);
  });

  test("safe requests from another site aren't blocked, but get NO cross-origin permission (no CORS headers)", async () => {
    const response = await server.client().get("/healthz", EVIL);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    const preflight = await server.client().request("OPTIONS", "/auth/login", undefined, { ...EVIL, "access-control-request-method": "POST" });
    assert.equal(preflight.headers.get("access-control-allow-origin"), null, "a preflight from another site is not granted");
  });

  test("the session cookie is Secure + HttpOnly + SameSite=Lax in production", async () => {
    const client = server.client();
    const response = await client.post("/auth/signup", { name: "Prod", email: uniqueEmail("prodcookie"), password: PASSWORD });
    assert.equal(response.status, 201);
    const cookie = response.headers.getSetCookie().find((value) => value.startsWith("dsaflow_sid="))!;
    for (const attribute of [/Secure/i, /HttpOnly/i, /SameSite=Lax/i]) assert.match(cookie, attribute);
  });

  test("error responses never leak stack traces or internals", async () => {
    const response = await server.client().request("POST", "/auth/login", "{broken", { "content-type": "application/json" });
    assert.equal(response.status, 400);
    assert.equal(/stack|node_modules|\.ts:\d+/i.test(JSON.stringify(response.body)), false);
  });
});
