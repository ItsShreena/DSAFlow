import type { NextFunction, Request, Response } from "express";

// -----------------------------------------------------------------------
// A small in-memory sliding-window rate limiter.
//
// Good enough for a single-process deployment (this project's scale); it
// does NOT share counts between multiple server instances. If the app is
// ever scaled horizontally, swap the `hits` map for a shared store (e.g.
// Redis) behind the same `rateLimit()` signature.
// -----------------------------------------------------------------------

type Options = {
  /** Window length in milliseconds. */
  windowMs: number;
  /** Max requests allowed per key within the window. */
  max: number;
  /** What to count by. Defaults to the client IP. */
  key?: (req: Request) => string;
  /** Short human-readable description shown in the 429 message. */
  message?: string;
};

export function rateLimit({ windowMs, max, key, message }: Options) {
  const hits = new Map<string, number[]>();

  // Drop stale keys now and then so the map can't grow without bound.
  const sweep = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [k, times] of hits) {
      if (times.every((t) => t <= cutoff)) hits.delete(k);
    }
  }, Math.max(windowMs, 60_000));
  sweep.unref(); // never keep the process alive just for cleanup

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    // RATE_LIMIT_SCALE lets the automated test-suite raise every limit (so a test that makes many
    // signups isn't throttled). It is deliberately ignored in production.
    const scale = process.env["NODE_ENV"] === "production" ? 1 : Number(process.env["RATE_LIMIT_SCALE"]) || 1;
    const limit = Math.max(1, Math.round(max * scale));
    const id = key ? key(req) : req.ip ?? "unknown";
    const recent = (hits.get(id) ?? []).filter((t) => t > now - windowMs);

    if (recent.length >= limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(429).json({
        error: "RATE_LIMITED",
        message: `${message ?? "Too many requests."} Try again in ${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}.`,
      });
      return;
    }

    recent.push(now);
    hits.set(id, recent);
    next();
  };
}
