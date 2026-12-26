import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, signUpUser, skipWithoutDatabase, startTestServer, uniqueEmail, type TestServer } from "../test-support/harness";

describe("auth API", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  describe("sign up", () => {
    test("creates the account, signs the user in, and never leaks the password hash", async () => {
      const client = server.client();
      const email = uniqueEmail("signup");
      const response = await client.post("/auth/signup", { name: "  Ada Lovelace  ", email: email.toUpperCase(), password: PASSWORD });
      assert.equal(response.status, 201);
      assert.equal(response.body.user.name, "Ada Lovelace", "name is trimmed");
      assert.equal(response.body.user.email, email.toLowerCase(), "email is normalised to lower case");
      assert.equal(response.body.user.emailVerified, false);
      assert.match(response.body.user.id, /^[0-9a-f-]{36}$/);
      assert.equal(JSON.stringify(response.body).includes("password"), false, "no password or hash in the response");
      assert.ok(client.sessionId, "a session cookie was set");
      assert.equal((await client.get("/auth/me")).status, 200);
    });

    test("the session cookie is httpOnly, SameSite=Lax, and not readable by scripts", async () => {
      const client = server.client();
      const email = uniqueEmail("cookie");
      const response = await client.post("/auth/signup", { name: "Cookie", email, password: PASSWORD });
      const setCookie = response.headers.getSetCookie().find((cookie) => cookie.startsWith("dsaflow_sid="))!;
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Lax/i);
      assert.match(setCookie, /Path=\//i);
      assert.ok(client.sessionId && client.sessionId.length >= 40, "the session id is a long random token");
    });

    test("rejects bad input with a readable 400", async () => {
      const client = server.client();
      const cases: Array<[string, unknown, RegExp]> = [
        ["missing everything", {}, /./],
        ["blank name", { name: "   ", email: uniqueEmail(), password: PASSWORD }, /name/i],
        ["name over 80 characters", { name: "n".repeat(81), email: uniqueEmail(), password: PASSWORD }, /80/],
        ["not an email", { name: "X", email: "not-an-email", password: PASSWORD }, /email/i],
        ["password too short", { name: "X", email: uniqueEmail(), password: "short" }, /8/],
        ["password too long", { name: "X", email: uniqueEmail(), password: "p".repeat(129) }, /128/],
        ["wrong types", { name: 5, email: {}, password: [] }, /./],
      ];
      for (const [label, body, message] of cases) {
        const response = await client.post("/auth/signup", body);
        assert.equal(response.status, 400, label);
        assert.match(String(response.body.message), message, label);
      }
    });

    test("a second sign-up with the same email (any letter case) is a 409", async () => {
      const first = server.client();
      const { email } = await signUpUser(first, "dup");
      const second = await server.client().post("/auth/signup", { name: "Other", email: email.toUpperCase(), password: PASSWORD });
      assert.equal(second.status, 409);
    });

    test("malformed JSON is a clean 400, not a 500", async () => {
      const response = await server.client().request("POST", "/auth/signup", "{not json", { "content-type": "application/json" });
      assert.equal(response.status, 400);
      assert.match(String(response.body.message), /valid JSON/i);
    });
  });

  describe("log in / me / log out", () => {
    test("log in works, and a wrong password and an unknown email are indistinguishable (no user enumeration)", async () => {
      const { email, password } = await signUpUser(server.client(), "login");
      const ok = server.client();
      assert.equal((await ok.post("/auth/login", { email, password })).status, 200);
      assert.equal((await ok.get("/auth/me")).body.user.email, email);

      const wrongPassword = await server.client().post("/auth/login", { email, password: "wrong-password-1" });
      const unknownEmail = await server.client().post("/auth/login", { email: uniqueEmail("ghost"), password: "wrong-password-1" });
      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownEmail.status, 401);
      assert.deepEqual(wrongPassword.body, unknownEmail.body, "identical response bodies");
    });

    test("login is case-insensitive on the email", async () => {
      const { email, password } = await signUpUser(server.client(), "case");
      assert.equal((await server.client().post("/auth/login", { email: email.toUpperCase(), password })).status, 200);
    });

    test("protected routes answer 401 without a session, and with a forged or garbage cookie", async () => {
      const anonymous = server.client();
      for (const path of ["/auth/me", "/progress"]) assert.equal((await anonymous.get(path)).status, 401, path);
      for (const cookie of ["dsaflow_sid=not-a-real-session", `dsaflow_sid=${"a".repeat(64)}`, "dsaflow_sid="]) {
        assert.equal((await anonymous.get("/auth/me", { cookie })).status, 401, cookie);
      }
    });

    test("logging out ends the session (the old cookie stops working) and logging out twice is harmless", async () => {
      const client = server.client();
      await signUpUser(client, "logout");
      const stolenCopy = client.cloneSession();
      assert.equal((await client.post("/auth/logout")).status, 204);
      assert.equal((await client.get("/auth/me")).status, 401);
      assert.equal((await stolenCopy.get("/auth/me")).status, 401, "the session is dead server-side, not just removed from this browser");
      assert.equal((await client.post("/auth/logout")).status, 204);
    });

    test("a user can be signed in on two devices at once, and logging out of one leaves the other signed in", async () => {
      const { email, password } = await signUpUser(server.client(), "devices");
      const phone = server.client(); const laptop = server.client();
      await phone.post("/auth/login", { email, password }); await laptop.post("/auth/login", { email, password });
      await phone.post("/auth/logout");
      assert.equal((await phone.get("/auth/me")).status, 401);
      assert.equal((await laptop.get("/auth/me")).status, 200);
    });
  });

  describe("profile and password", () => {
    test("renaming trims, validates, and requires a session", async () => {
      const client = server.client();
      await signUpUser(client, "rename");
      assert.equal((await server.client().patch("/auth/profile", { name: "X" })).status, 401);
      assert.equal((await client.patch("/auth/profile", {})).status, 400);
      assert.equal((await client.patch("/auth/profile", { name: "   " })).status, 400);
      assert.equal((await client.patch("/auth/profile", { name: "n".repeat(81) })).status, 400);
      const renamed = await client.patch("/auth/profile", { name: "  New Name  " });
      assert.equal(renamed.status, 200);
      assert.equal(renamed.body.user.name, "New Name");
      assert.equal((await client.get("/auth/me")).body.user.name, "New Name", "and it persisted");
    });

    test("changing the password: checks the current one, enforces the rules, signs OTHER devices out, keeps this one in", async () => {
      const { email, password } = await signUpUser(server.client(), "pw");
      const here = server.client(); const elsewhere = server.client();
      await here.post("/auth/login", { email, password }); await elsewhere.post("/auth/login", { email, password });
      const attempts: Array<[string, unknown]> = [
        ["wrong current password", { currentPassword: "nope-nope-1", newPassword: "brand-new-pass-1" }],
        ["new password too short", { currentPassword: password, newPassword: "short" }],
        ["new password same as old", { currentPassword: password, newPassword: password }],
        ["missing fields", {}],
      ];
      for (const [label, body] of attempts) assert.equal((await here.post("/auth/change-password", body)).status, 400, label);
      assert.equal((await here.post("/auth/change-password", { currentPassword: password, newPassword: "brand-new-pass-1" })).status, 204);
      assert.equal((await here.get("/auth/me")).status, 200, "the device that changed it stays signed in");
      assert.equal((await elsewhere.get("/auth/me")).status, 401, "other devices are signed out");
      assert.equal((await server.client().post("/auth/login", { email, password })).status, 401, "the old password no longer works");
      assert.equal((await server.client().post("/auth/login", { email, password: "brand-new-pass-1" })).status, 200);
    });

    test("changing the password requires a session", async () => {
      assert.equal((await server.client().post("/auth/change-password", { currentPassword: "a", newPassword: "bbbbbbbb" })).status, 401);
    });
  });
});
