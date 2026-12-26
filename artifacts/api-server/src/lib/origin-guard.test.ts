import { test } from "node:test";
import assert from "node:assert/strict";
import { isRequestOriginAllowed, parseAllowedOrigins } from "./origin-guard";

const base = { method: "POST", host: "app.example.com", allowedOrigins: [] as string[], production: true };

test("safe methods are never blocked, whatever the origin", () => {
  for (const method of ["GET", "HEAD", "OPTIONS", "get"]) assert.equal(isRequestOriginAllowed({ ...base, method, origin: "https://evil.example" }), true, method);
});

test("a request with no Origin header is allowed (curl, server-to-server: CSRF is a browser-only attack)", () => {
  assert.equal(isRequestOriginAllowed({ ...base, origin: undefined }), true);
});

test("same-origin browser requests are allowed (Origin host equals the request host)", () => {
  assert.equal(isRequestOriginAllowed({ ...base, origin: "https://app.example.com" }), true);
  assert.equal(isRequestOriginAllowed({ ...base, host: "localhost:8787", origin: "http://localhost:8787" }), true);
});

test("production with no WEB_ORIGIN accepts ONLY the same origin", () => {
  for (const origin of ["https://evil.example", "https://app.example.com.evil.example", "https://evilapp.example.com", "http://localhost:5173"]) {
    assert.equal(isRequestOriginAllowed({ ...base, origin }), false, origin);
  }
});

test("malformed origins are blocked — including the literal 'null' sent by sandboxed pages", () => {
  for (const origin of ["null", "not a url", "", "javascript:alert(1)"]) assert.equal(isRequestOriginAllowed({ ...base, origin }), false, JSON.stringify(origin));
});

test("configured origins are allowed; everything else is blocked", () => {
  const allowedOrigins = ["https://web.example.com", "https://admin.example.com"];
  assert.equal(isRequestOriginAllowed({ ...base, allowedOrigins, origin: "https://web.example.com" }), true);
  assert.equal(isRequestOriginAllowed({ ...base, allowedOrigins, origin: "https://admin.example.com" }), true);
  assert.equal(isRequestOriginAllowed({ ...base, allowedOrigins, origin: "https://evil.example" }), false);
  assert.equal(isRequestOriginAllowed({ ...base, allowedOrigins, origin: "http://web.example.com" }), false, "scheme must match");
  assert.equal(isRequestOriginAllowed({ ...base, allowedOrigins, origin: "https://web.example.com:8443" }), false, "port must match");
});

test("development with no WEB_ORIGIN allows any origin (so the Vite proxy and local tools just work)", () => {
  assert.equal(isRequestOriginAllowed({ ...base, production: false, origin: "http://localhost:5173" }), true);
  assert.equal(isRequestOriginAllowed({ ...base, production: false, origin: "https://anything.example" }), true);
});

test("development WITH WEB_ORIGIN set is strict again", () => {
  assert.equal(isRequestOriginAllowed({ ...base, production: false, allowedOrigins: ["http://localhost:5173"], origin: "http://localhost:9999" }), false);
});

test("parseAllowedOrigins trims, drops empties and trailing slashes", () => {
  assert.deepEqual(parseAllowedOrigins(" https://a.example/ , ,https://b.example "), ["https://a.example", "https://b.example"]);
  assert.deepEqual(parseAllowedOrigins(undefined), []);
  assert.deepEqual(parseAllowedOrigins(""), []);
});
