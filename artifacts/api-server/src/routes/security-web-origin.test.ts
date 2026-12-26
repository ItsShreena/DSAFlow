process.env["NODE_ENV"] = "production";
process.env["WEB_ORIGIN"] = "https://app.example.com/,https://admin.example.com"; // note the trailing slash: a common misconfiguration

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { skipWithoutDatabase, startTestServer, type TestServer } from "../test-support/harness";

describe("production security with WEB_ORIGIN configured (frontend on a different origin)", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });
  const login = (origin: string) => server.client().post("/auth/login", { email: "nobody@example.test", password: "wrong-password-1" }, { origin });

  test("each configured origin may call the API, and is granted credentialed CORS access", async () => {
    for (const origin of ["https://app.example.com", "https://admin.example.com"]) {
      const response = await login(origin);
      assert.equal(response.status, 401, `${origin} reaches the login handler`);
      assert.equal(response.headers.get("access-control-allow-origin"), origin);
      assert.equal(response.headers.get("access-control-allow-credentials"), "true");
    }
  });

  test("any other origin — including near-misses — is blocked and granted nothing", async () => {
    for (const origin of ["https://evil.example", "http://app.example.com", "https://app.example.com:8443", "https://app.example.com.evil.example", "https://sub.app.example.com"]) {
      const response = await login(origin);
      assert.equal(response.status, 403, origin);
      assert.equal(response.headers.get("access-control-allow-origin"), null, origin);
    }
  });

  test("a CORS preflight from a configured origin is answered; from any other it is not", async () => {
    const good = await server.client().request("OPTIONS", "/auth/login", undefined, { origin: "https://app.example.com", "access-control-request-method": "POST", "access-control-request-headers": "content-type" });
    assert.equal(good.headers.get("access-control-allow-origin"), "https://app.example.com");
    const bad = await server.client().request("OPTIONS", "/auth/login", undefined, { origin: "https://evil.example", "access-control-request-method": "POST" });
    assert.equal(bad.headers.get("access-control-allow-origin"), null);
  });
});
