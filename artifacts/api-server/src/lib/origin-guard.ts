import type { NextFunction, Request, Response } from "express";

// -----------------------------------------------------------------------
// CSRF defence for a cookie-session API: reject state-changing requests that
// a browser says came from a different site.
//
// Browsers attach an `Origin` header to cross-site POST/PATCH/DELETE requests,
// and a page on another site cannot forge it. So for unsafe methods we require
// the Origin (when present) to be one we trust. This sits on top of the
// `SameSite=Lax` session cookie, which already blocks most cross-site sends.
//
// Rules:
//  - Safe methods (GET/HEAD/OPTIONS) are never blocked.
//  - No Origin header => not a browser cross-site request (curl, server-to-server):
//    allowed. CSRF is a browser-only attack.
//  - WEB_ORIGIN set => allow those origins, plus this server's own origin.
//  - WEB_ORIGIN unset, development => allow all (the Vite dev proxy and local
//    tools work out of the box).
//  - WEB_ORIGIN unset, production => same-origin only (Origin host must equal
//    the request's host); nothing else is trusted by default.
// -----------------------------------------------------------------------

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type OriginDecisionInput = {
  method: string;
  origin: string | undefined;
  /** The host (with port) the request was addressed to. */
  host: string | undefined;
  allowedOrigins: readonly string[];
  production: boolean;
};

/** Pure decision function — kept separate from Express so it is easy to reason about and test. */
export function isRequestOriginAllowed({ method, origin, host, allowedOrigins, production }: OriginDecisionInput): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true;
  if (origin === undefined) return true;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false; // includes the literal string "null" sent by sandboxed contexts
  }

  if (allowedOrigins.includes(origin)) return true;
  if (host !== undefined && originHost === host) return true; // same-origin deployment
  if (allowedOrigins.length === 0 && !production) return true; // local development
  return false;
}

export function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? "").split(",").map((item) => item.trim().replace(/\/$/, "")).filter(Boolean);
}

export function originGuard(req: Request, res: Response, next: NextFunction): void {
  const allowed = isRequestOriginAllowed({
    method: req.method,
    origin: req.get("origin"),
    host: req.host, // honours TRUST_PROXY / X-Forwarded-Host when configured
    allowedOrigins: parseAllowedOrigins(process.env["WEB_ORIGIN"]),
    production: process.env["NODE_ENV"] === "production",
  });
  if (!allowed) {
    res.status(403).json({ error: "FORBIDDEN_ORIGIN", message: "Cross-site requests are not allowed." });
    return;
  }
  next();
}
