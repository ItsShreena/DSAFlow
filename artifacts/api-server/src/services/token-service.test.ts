import { test } from "node:test";
import assert from "node:assert/strict";
import { createTokenService, fingerprint } from "./token-service";

const SECRET = "a-long-enough-test-secret-value";
const HOUR = 60 * 60 * 1000;
const make = (now = () => 1_000_000) => createTokenService({ secret: SECRET, now });

test("a fresh token verifies for the right purpose and binding", () => {
  const tokens = make();
  const token = tokens.create("password-reset", "user-1", HOUR, "binding-A");
  assert.deepEqual(tokens.peek(token, "password-reset"), { userId: "user-1" });
  assert.equal(tokens.verify(token, "password-reset", "binding-A"), true);
});

test("a token is only good for the purpose it was made for", () => {
  const tokens = make();
  const token = tokens.create("email-verify", "u", HOUR, "b");
  assert.equal(tokens.verify(token, "password-reset", "b"), false);
  assert.equal(tokens.peek(token, "password-reset"), null);
});

test("a token stops verifying once the account state it was bound to changes (single-use reset links)", () => {
  const tokens = make();
  const token = tokens.create("password-reset", "u", HOUR, fingerprint("old-password-hash"));
  assert.equal(tokens.verify(token, "password-reset", fingerprint("old-password-hash")), true);
  assert.equal(tokens.verify(token, "password-reset", fingerprint("new-password-hash")), false);
});

test("tokens expire, using the injected clock", () => {
  let now = 1_000_000;
  const tokens = make(() => now);
  const token = tokens.create("password-reset", "u", HOUR, "b");
  now += HOUR - 1;
  assert.equal(tokens.verify(token, "password-reset", "b"), true);
  now += 1;
  assert.equal(tokens.verify(token, "password-reset", "b"), false, "expired exactly at the TTL");
  assert.equal(tokens.peek(token, "password-reset"), null);
});

test("tampering is detected: edited payload, edited signature, swapped user id", () => {
  const tokens = make();
  const token = tokens.create("password-reset", "victim", HOUR, "b");
  const [payload, signature] = token.split(".");
  const forgedPayload = Buffer.from(JSON.stringify({ p: "password-reset", u: "attacker", e: 9_999_999_999 })).toString("base64url");
  assert.equal(tokens.verify(`${forgedPayload}.${signature}`, "password-reset", "b"), false);
  assert.equal(tokens.verify(`${payload}.${signature.slice(0, -2)}AA`, "password-reset", "b"), false);
  assert.equal(tokens.verify(`${payload}.`, "password-reset", "b"), false);
});

test("a token signed with a different secret is rejected", () => {
  const other = createTokenService({ secret: "a-completely-different-secret", now: () => 1_000_000 });
  const forged = other.create("password-reset", "u", HOUR, "b");
  assert.equal(make().verify(forged, "password-reset", "b"), false);
});

test("garbage input is rejected without throwing", () => {
  const tokens = make();
  for (const junk of [undefined, null, 42, {}, [], "", "abc", "a.b", "a.b.c", ".", "..", "x".repeat(2000), "%%%.%%%", `${Buffer.from("not json").toString("base64url")}.sig`]) {
    assert.doesNotThrow(() => tokens.peek(junk, "password-reset"));
    assert.equal(tokens.peek(junk, "password-reset"), null, String(junk).slice(0, 20));
    assert.equal(tokens.verify(junk, "password-reset", "b"), false, String(junk).slice(0, 20));
  }
});

test("a well-formed payload with the wrong shape is rejected", () => {
  const tokens = make();
  for (const claim of [{ p: "admin", u: "x", e: 9e12 }, { p: "password-reset", u: 5, e: 9e12 }, { p: "password-reset", u: "x", e: "soon" }, { u: "x", e: 9e12 }]) {
    const payload = Buffer.from(JSON.stringify(claim)).toString("base64url");
    assert.equal(tokens.peek(`${payload}.sig`, "password-reset"), null, JSON.stringify(claim));
  }
});

test("fingerprint is stable, short, and differs for different inputs", () => {
  assert.equal(fingerprint("x"), fingerprint("x"));
  assert.notEqual(fingerprint("x"), fingerprint("y"));
  assert.equal(fingerprint("x").length, 24);
});
