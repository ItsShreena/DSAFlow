process.env["RATE_LIMIT_SCALE"] = "1"; // test the REAL limit

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, signUpUser, skipWithoutDatabase, startTestServer, type TestServer } from "../test-support/harness";

describe("password-change rate limit", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test("10 attempts per 15 minutes per user, then 429 — and it is per USER, not per IP", async () => {
    const guesser = server.client(); const bystander = server.client();
    await signUpUser(guesser, "guesser"); await signUpUser(bystander, "bystander");
    for (let i = 0; i < 10; i += 1) {
      const response = await guesser.post("/auth/change-password", { currentPassword: `wrong-guess-${i}`, newPassword: "a-new-password-1" });
      assert.equal(response.status, 400, `guess ${i + 1}`);
    }
    const blocked = await guesser.post("/auth/change-password", { currentPassword: PASSWORD, newPassword: "a-new-password-1" });
    assert.equal(blocked.status, 429, "even the correct current password is refused once the limit is hit");
    assert.match(blocked.body.message, /Too many password change attempts/);
    const other = await bystander.post("/auth/change-password", { currentPassword: PASSWORD, newPassword: "a-new-password-1" });
    assert.equal(other.status, 204, "another user on the same IP is unaffected");
  });
});
