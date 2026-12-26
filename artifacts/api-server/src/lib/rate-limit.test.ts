import { test } from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "./rate-limit";

function run(limiter: ReturnType<typeof rateLimit>, req: Partial<Request> = { ip: "1.2.3.4" }) {
  const result = { passed: false, status: 0, body: undefined as any, headers: {} as Record<string, string> };
  const res = {
    setHeader: (name: string, value: string) => { result.headers[name] = value; },
    status(code: number) { result.status = code; return this; },
    json(body: unknown) { result.body = body; return this; },
  } as unknown as Response;
  limiter(req as Request, res, (() => { result.passed = true; }) as NextFunction);
  return result;
}

test("allows up to `max` requests, then answers 429 with Retry-After", (t) => {
  t.mock.method(Date, "now", () => 10_000);
  process.env["RATE_LIMIT_SCALE"] = "1";
  const limiter = rateLimit({ windowMs: 60_000, max: 3, message: "Slow down." });
  for (let i = 0; i < 3; i += 1) assert.equal(run(limiter).passed, true, `request ${i + 1}`);
  const blocked = run(limiter);
  assert.equal(blocked.passed, false);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error, "RATE_LIMITED");
  assert.match(blocked.body.message, /Slow down\. Try again in 60 seconds/);
  assert.equal(blocked.headers["Retry-After"], "60");
});

test("the window slides: once the oldest request ages out, a new one is allowed", (t) => {
  let now = 0;
  t.mock.method(Date, "now", () => now);
  process.env["RATE_LIMIT_SCALE"] = "1";
  const limiter = rateLimit({ windowMs: 1000, max: 2 });
  assert.equal(run(limiter).passed, true);
  now = 500; assert.equal(run(limiter).passed, true);
  now = 900; assert.equal(run(limiter).passed, false);
  now = 1001; assert.equal(run(limiter).passed, true, "the first request (t=0) has left the window");
  now = 1002; assert.equal(run(limiter).passed, false, "…but t=500 and t=1001 still count");
});

test("keys are counted independently (different IPs / a custom key function)", (t) => {
  t.mock.method(Date, "now", () => 5);
  process.env["RATE_LIMIT_SCALE"] = "1";
  const byIp = rateLimit({ windowMs: 1000, max: 1 });
  assert.equal(run(byIp, { ip: "1.1.1.1" }).passed, true);
  assert.equal(run(byIp, { ip: "1.1.1.1" }).passed, false);
  assert.equal(run(byIp, { ip: "2.2.2.2" }).passed, true);
  const byUser = rateLimit({ windowMs: 1000, max: 1, key: (req) => (req as any).who });
  assert.equal(run(byUser, { who: "a" } as any).passed, true);
  assert.equal(run(byUser, { who: "b" } as any).passed, true);
  assert.equal(run(byUser, { who: "a" } as any).passed, false);
});

test("RATE_LIMIT_SCALE raises the limit in development/test but is IGNORED in production", (t) => {
  t.mock.method(Date, "now", () => 5);
  const limiter = rateLimit({ windowMs: 1000, max: 2 });
  process.env["RATE_LIMIT_SCALE"] = "5";
  for (let i = 0; i < 10; i += 1) assert.equal(run(limiter, { ip: "scaled" }).passed, true);
  assert.equal(run(limiter, { ip: "scaled" }).passed, false, "limit is 2 x 5 = 10");

  const previous = process.env["NODE_ENV"];
  process.env["NODE_ENV"] = "production";
  try {
    assert.equal(run(limiter, { ip: "prod" }).passed, true);
    assert.equal(run(limiter, { ip: "prod" }).passed, true);
    assert.equal(run(limiter, { ip: "prod" }).passed, false, "in production the scale must not apply");
  } finally {
    process.env["NODE_ENV"] = previous;
  }
});
