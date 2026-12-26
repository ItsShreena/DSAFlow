// Must be set before the app is imported (the token service reads it on first use).
process.env["AUTH_TOKEN_SECRET"] = "account-test-secret-0123456789";
process.env["APP_URL"] = "http://app.test";
delete process.env["RESEND_API_KEY"]; // use the development mailer, which records messages in an outbox

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, signUpUser, skipWithoutDatabase, startTestServer, uniqueEmail, waitFor, wait, type TestServer } from "../test-support/harness";
import { clearOutbox, getOutbox } from "../services/mail-service";
import { createTokenService, fingerprint } from "../services/token-service";

const HOUR = 60 * 60 * 1000;
const tokenIn = (text: string) => decodeURIComponent(text.match(/[?&]token=([^\s&]+)/)![1]);
const mailTo = (email: string, subject: RegExp) => getOutbox().filter((message) => message.to === email.toLowerCase() && subject.test(message.subject));

describe("account features", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  describe("email verification", () => {
    test("signing up emails a verification link to that address, and the account starts unverified", async () => {
      clearOutbox();
      const client = server.client();
      const { email, user } = await signUpUser(client, "verify");
      const [message] = await waitFor(() => { const found = mailTo(email, /confirm/i); return found.length ? found : undefined; });
      assert.match(message.text, /http:\/\/app\.test\/verify-email\?token=/);
      assert.equal(user.emailVerified, false);
    });

    test("following the link verifies the account; the link can be used again harmlessly", async () => {
      clearOutbox();
      const client = server.client();
      const { email } = await signUpUser(client, "verify2");
      const [message] = await waitFor(() => { const found = mailTo(email, /confirm/i); return found.length ? found : undefined; });
      const token = tokenIn(message.text);
      const anonymous = server.client(); // verifying needs no login: people open the link from their inbox
      assert.equal((await anonymous.post("/auth/verify-email", { token })).status, 204);
      assert.equal((await client.get("/auth/me")).body.user.emailVerified, true);
      assert.equal((await anonymous.post("/auth/verify-email", { token })).status, 204, "idempotent");
    });

    test("bad tokens are rejected: garbage, tampered, missing, and a reset token used as a verification token", async () => {
      const anonymous = server.client();
      assert.equal((await anonymous.post("/auth/verify-email", {})).status, 400);
      assert.equal((await anonymous.post("/auth/verify-email", { token: "garbage" })).status, 400);
      clearOutbox();
      const { email } = await signUpUser(server.client(), "verify3");
      const [message] = await waitFor(() => { const found = mailTo(email, /confirm/i); return found.length ? found : undefined; });
      const real = tokenIn(message.text);
      const [payload, signature] = real.split(".");
      assert.equal((await anonymous.post("/auth/verify-email", { token: `${payload}.${signature.slice(0, -3)}abc` })).status, 400, "tampered signature");
      await anonymous.post("/auth/forgot-password", { email });
      const [reset] = await waitFor(() => { const found = mailTo(email, /reset/i); return found.length ? found : undefined; });
      assert.equal((await anonymous.post("/auth/verify-email", { token: tokenIn(reset.text) })).status, 400, "wrong purpose");
    });

    test("resending requires a login, sends a new email while unverified, and does nothing once verified", async () => {
      assert.equal((await server.client().post("/auth/resend-verification")).status, 401);
      clearOutbox();
      const client = server.client();
      const { email } = await signUpUser(client, "resend");
      await waitFor(() => mailTo(email, /confirm/i).length === 1 || undefined);
      assert.equal((await client.post("/auth/resend-verification")).status, 204);
      const second = await waitFor(() => (mailTo(email, /confirm/i).length === 2 ? mailTo(email, /confirm/i) : undefined));
      await client.post("/auth/verify-email", { token: tokenIn(second[1].text) });
      assert.equal((await client.post("/auth/resend-verification")).status, 204);
      await wait(150);
      assert.equal(mailTo(email, /confirm/i).length, 2, "already verified: no third email");
    });
  });

  describe("forgot / reset password", () => {
    test("answers identically whether or not the account exists (no user enumeration), and only emails real accounts", async () => {
      clearOutbox();
      const { email } = await signUpUser(server.client(), "forgot");
      clearOutbox();
      const known = await server.client().post("/auth/forgot-password", { email });
      const unknown = await server.client().post("/auth/forgot-password", { email: uniqueEmail("nobody") });
      assert.equal(known.status, 202);
      assert.equal(unknown.status, 202);
      assert.deepEqual(known.body, unknown.body);
      await waitFor(() => mailTo(email, /reset/i).length || undefined);
      await wait(150);
      assert.equal(getOutbox().length, 1, "exactly one email went out — to the real account only");
      assert.match(mailTo(email, /reset/i)[0].text, /http:\/\/app\.test\/reset-password\?token=/);
    });

    test("is case-insensitive on the email, and rejects missing or non-string input", async () => {
      clearOutbox();
      const { email } = await signUpUser(server.client(), "forgotcase");
      clearOutbox();
      assert.equal((await server.client().post("/auth/forgot-password", { email: email.toUpperCase() })).status, 202);
      await waitFor(() => mailTo(email, /reset/i).length || undefined);
      for (const body of [{}, { email: 5 }, { email: "" }, { email: "x".repeat(300) }]) assert.equal((await server.client().post("/auth/forgot-password", body)).status, 400, JSON.stringify(body).slice(0, 30));
    });

    test("the emailed link resets the password ONCE, signs the account out everywhere, and the old password stops working", async () => {
      const signedIn = server.client();
      const { email, password } = await signUpUser(signedIn, "reset");
      clearOutbox();
      await server.client().post("/auth/forgot-password", { email });
      const [message] = await waitFor(() => { const found = mailTo(email, /reset/i); return found.length ? found : undefined; });
      const token = tokenIn(message.text);
      const anonymous = server.client();
      assert.equal((await anonymous.post("/auth/reset-password", { token, newPassword: "a-brand-new-pass-9" })).status, 204);
      assert.equal((await signedIn.get("/auth/me")).status, 401, "existing sessions are revoked");
      assert.equal((await server.client().post("/auth/login", { email, password })).status, 401, "old password");
      assert.equal((await server.client().post("/auth/login", { email, password: "a-brand-new-pass-9" })).status, 200, "new password");
      assert.equal((await anonymous.post("/auth/reset-password", { token, newPassword: "yet-another-pass-9" })).status, 400, "the link works only once");
    });

    test("a too-weak new password is rejected WITHOUT using up the link", async () => {
      const { email } = await signUpUser(server.client(), "weak");
      clearOutbox();
      await server.client().post("/auth/forgot-password", { email });
      const [message] = await waitFor(() => { const found = mailTo(email, /reset/i); return found.length ? found : undefined; });
      const token = tokenIn(message.text);
      assert.equal((await server.client().post("/auth/reset-password", { token, newPassword: "short" })).status, 400);
      assert.equal((await server.client().post("/auth/reset-password", { token, newPassword: "p".repeat(129) })).status, 400);
      assert.equal((await server.client().post("/auth/reset-password", { token, newPassword: "a-good-new-pass-1" })).status, 204);
    });

    test("an outstanding reset link dies when the password is changed another way", async () => {
      const client = server.client();
      const { email, password } = await signUpUser(client, "stale");
      clearOutbox();
      await server.client().post("/auth/forgot-password", { email });
      const [message] = await waitFor(() => { const found = mailTo(email, /reset/i); return found.length ? found : undefined; });
      assert.equal((await client.post("/auth/change-password", { currentPassword: password, newPassword: "changed-it-myself-1" })).status, 204);
      assert.equal((await server.client().post("/auth/reset-password", { token: tokenIn(message.text), newPassword: "attacker-chosen-1" })).status, 400);
    });

    test("expired, tampered, and forged links are rejected", async () => {
      const { email, user } = await signUpUser(server.client(), "bad");
      clearOutbox();
      await server.client().post("/auth/forgot-password", { email });
      const [message] = await waitFor(() => { const found = mailTo(email, /reset/i); return found.length ? found : undefined; });
      const real = tokenIn(message.text);
      const anonymous = server.client();
      const post = (token: string) => anonymous.post("/auth/reset-password", { token, newPassword: "a-good-new-pass-1" });

      const [payload, signature] = real.split(".");
      assert.equal((await post(`${payload}.${signature.slice(0, -3)}abc`)).status, 400, "tampered signature");
      const swapped = Buffer.from(JSON.stringify({ p: "password-reset", u: "00000000-0000-0000-0000-000000000000", e: Date.now() + HOUR })).toString("base64url");
      assert.equal((await post(`${swapped}.${signature}`)).status, 400, "token moved to another user id");
      assert.equal((await post("garbage")).status, 400);
      assert.equal((await anonymous.post("/auth/reset-password", { token: real })).status, 400, "missing newPassword");

      // A correctly signed token that has expired, and one signed with the wrong secret.
      const { db, usersTable } = await import("@workspace/db");
      const { eq } = await import("drizzle-orm");
      const row = await db.query.usersTable.findFirst({ where: eq(usersTable.id, user.id) });
      const binding = fingerprint(row!.passwordHash);
      const expired = createTokenService({ secret: process.env["AUTH_TOKEN_SECRET"]!, now: () => Date.now() - 2 * HOUR }).create("password-reset", user.id, HOUR, binding);
      assert.equal((await post(expired)).status, 400, "expired");
      const wrongSecret = createTokenService({ secret: "some-other-secret-entirely" }).create("password-reset", user.id, HOUR, binding);
      assert.equal((await post(wrongSecret)).status, 400, "signed with a different secret");
      assert.equal((await post(real)).status, 204, "…while the genuine link still works");
    });
  });

  describe("delete account", () => {
    test("requires a login and the correct password", async () => {
      assert.equal((await server.client().delete("/auth/account", { password: PASSWORD })).status, 401);
      const client = server.client();
      await signUpUser(client, "delguard");
      assert.equal((await client.delete("/auth/account", {})).status, 400, "no password");
      assert.equal((await client.delete("/auth/account", { password: "wrong-password-1" })).status, 400, "wrong password");
      assert.equal((await client.get("/auth/me")).status, 200, "and the account is still there");
    });

    test("deletes the account and ALL its data, ends the session, and frees the email address", async () => {
      const client = server.client();
      const { email, password, user } = await signUpUser(client, "delete");
      await client.post("/progress/runs", { problemId: "two-sum", passed: true });
      const bystander = server.client();
      await signUpUser(bystander, "bystander");
      await bystander.post("/progress/runs", { problemId: "two-sum", passed: true });

      const response = await client.delete("/auth/account", { password });
      assert.equal(response.status, 204);
      assert.ok(response.headers.getSetCookie().some((cookie) => /dsaflow_sid=;/.test(cookie) || /max-age=0/i.test(cookie) || /expires=thu, 01 jan 1970/i.test(cookie)), "session cookie is cleared");
      assert.equal((await client.get("/auth/me")).status, 401);
      assert.equal((await server.client().post("/auth/login", { email, password })).status, 401, "cannot log in any more");

      const { db, usersTable, problemProgressTable, activityDaysTable, sessionsTable } = await import("@workspace/db");
      const { eq } = await import("drizzle-orm");
      assert.equal((await db.select().from(usersTable).where(eq(usersTable.id, user.id))).length, 0);
      assert.equal((await db.select().from(problemProgressTable).where(eq(problemProgressTable.userId, user.id))).length, 0, "progress cascaded");
      assert.equal((await db.select().from(activityDaysTable).where(eq(activityDaysTable.userId, user.id))).length, 0, "activity cascaded");
      assert.equal((await db.select().from(sessionsTable).where(eq(sessionsTable.userId, user.id))).length, 0, "sessions cascaded");

      assert.equal(Object.keys((await bystander.get("/progress")).body.problems).length, 1, "other users' data is untouched");
      assert.equal((await server.client().post("/auth/signup", { name: "Again", email, password })).status, 201, "the email can be registered again");
    });
  });
});
