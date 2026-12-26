import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { devSecret, createTokenService } from "./token-service";

describe("development token secret", () => {
  let dir: string;
  before(() => { dir = mkdtempSync(join(tmpdir(), "dsaflow-secret-")); process.env["DEV_SECRETS_DIR"] = dir; });
  after(() => { delete process.env["DEV_SECRETS_DIR"]; rmSync(dir, { recursive: true, force: true }); });

  test("is created on first use, is long, and is stored with owner-only permissions", () => {
    const secret = devSecret();
    assert.ok(secret.length >= 32);
    assert.equal(readFileSync(join(dir, "auth-token-secret"), "utf8").trim(), secret);
    assert.equal(statSync(join(dir, "auth-token-secret")).mode & 0o777, 0o600);
  });

  test("the same secret is returned on every later start, so a link made before a restart still verifies after it", () => {
    const first = devSecret();
    const tokens = createTokenService({ secret: first });
    const link = tokens.create("password-reset", "user-1", 60_000, "binding");
    const afterRestart = createTokenService({ secret: devSecret() });
    assert.equal(afterRestart.verify(link, "password-reset", "binding"), true);
  });

  test("a stored secret that is too short is replaced rather than used", () => {
    writeFileSync(join(dir, "auth-token-secret"), "short\n");
    const secret = devSecret();
    assert.ok(secret.length >= 32);
    assert.notEqual(secret, "short");
  });
});
