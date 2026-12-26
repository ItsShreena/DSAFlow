import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// -----------------------------------------------------------------------
// Signed, expiring, single-purpose tokens for emailed links (password reset,
// email verification). Stateless: nothing is stored in the database.
//
//   token = base64url(JSON{purpose, userId, expiresAt}) + "." + HMAC(payload | binding)
//
// The "binding" is a value from the user's CURRENT account state mixed into the
// signature. For a password reset it is a fingerprint of the current password
// hash, so the moment the password changes (including by using the link) every
// outstanding reset link stops verifying — they are effectively single-use.
// -----------------------------------------------------------------------

export type TokenPurpose = "password-reset" | "email-verify";

type Claim = { p: TokenPurpose; u: string; e: number };

export type TokenService = ReturnType<typeof createTokenService>;

export function createTokenService({ secret, now = Date.now }: { secret: string; now?: () => number }) {
  const sign = (payload: string, binding: string) => createHmac("sha256", secret).update(`${payload}|${binding}`).digest("base64url");

  function parse(token: unknown): { payload: string; signature: string; claim: Claim } | null {
    if (typeof token !== "string" || token.length > 600) return null;
    const parts = token.split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    try {
      const claim = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as Partial<Claim>;
      if ((claim.p !== "password-reset" && claim.p !== "email-verify") || typeof claim.u !== "string" || typeof claim.e !== "number") return null;
      return { payload: parts[0], signature: parts[1], claim: claim as Claim };
    } catch {
      return null;
    }
  }

  return {
    create(purpose: TokenPurpose, userId: string, ttlMs: number, binding: string): string {
      const payload = Buffer.from(JSON.stringify({ p: purpose, u: userId, e: now() + ttlMs } satisfies Claim)).toString("base64url");
      return `${payload}.${sign(payload, binding)}`;
    },

    /**
     * Step 1: who does this token CLAIM to be for? Nothing here is trusted yet (the signature is
     * unchecked) — it only tells the caller which account to load so it can compute the binding.
     */
    peek(token: unknown, purpose: TokenPurpose): { userId: string } | null {
      const parsed = parse(token);
      if (!parsed || parsed.claim.p !== purpose || parsed.claim.e <= now()) return null;
      return { userId: parsed.claim.u };
    },

    /** Step 2: is the token genuine, unexpired, for this purpose, and still valid for the account's current state? */
    verify(token: unknown, purpose: TokenPurpose, binding: string): boolean {
      const parsed = parse(token);
      if (!parsed || parsed.claim.p !== purpose || parsed.claim.e <= now()) return false;
      const expected = Buffer.from(sign(parsed.payload, binding));
      const actual = Buffer.from(parsed.signature);
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    },
  };
}

/** A short fingerprint of a secret value, safe to mix into a signature. */
export const fingerprint = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 24);

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";

let cached: TokenService | null | undefined;

/** The development secret, created on first use and reused on every later start (stored in .dev-secrets/, which is git-ignored). */
export function devSecret(log?: { info?: (message: string) => void }): string {
  const dir = process.env["DEV_SECRETS_DIR"] ?? join(process.cwd(), ".dev-secrets");
  const file = join(dir, "auth-token-secret");
  if (existsSync(file)) {
    const stored = readFileSync(file, "utf8").trim();
    if (stored.length >= 32) return stored;
  }
  const fresh = randomBytes(32).toString("hex");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, fresh + "\n", { mode: 0o600 });
  log?.info?.(`Created a development token secret at ${file} (AUTH_TOKEN_SECRET not set). Emailed links will keep working across restarts.`);
  return fresh;
}

/**
 * The app-wide token service, or null when it can't be used safely:
 *  - AUTH_TOKEN_SECRET (≥ 16 chars) is required in production;
 *  - in development a random per-process secret is used (links stop working after a restart).
 */
export function getTokenService(log?: { warn: (message: string) => void }): TokenService | null {
  if (cached !== undefined) return cached;
  const secret = process.env["AUTH_TOKEN_SECRET"];
  if (secret && secret.length >= 16) {
    cached = createTokenService({ secret });
  } else if (process.env["NODE_ENV"] === "production") {
    cached = null;
  } else {
    // Development: keep one secret on disk (git-ignored) so emailed links keep working across restarts.
    cached = createTokenService({ secret: devSecret(log && { info: log.warn }) });
  }
  return cached;
}

/** Test hook: forget the cached service so a test can change the environment. */
export function resetTokenServiceForTests(): void {
  cached = undefined;
}
