import { randomUUID } from "node:crypto";
import { once } from "node:events";
import type { AddressInfo } from "node:net";

// -----------------------------------------------------------------------
// Shared helpers for the API integration tests.
//
// These tests start the real Express app in-process on a random port and talk
// to it over HTTP with a cookie-keeping client, against a real Postgres
// database (DATABASE_URL). They only ever create users whose email matches
// `apitest+…@example.test`, and delete exactly those afterwards — so pointing
// them at a development database is safe (never point them at production).
//
// Each test FILE runs in its own process, so the app's in-memory rate limiters
// start fresh per file.
// -----------------------------------------------------------------------

process.env["LOG_LEVEL"] ??= "silent";
process.env["RATE_LIMIT_SCALE"] ??= "100"; // relaxed limits, unless a test file sets its own

export const hasDatabase = Boolean(process.env["DATABASE_URL"]);
export const skipWithoutDatabase: string | false = hasDatabase ? false : "DATABASE_URL is not set — these tests need a Postgres database (see README → Testing)";

export type ApiResponse = { status: number; body: any; headers: Headers };

export class ApiClient {
  private cookies = new Map<string, string>();

  constructor(private readonly baseUrl: string, private readonly defaultHeaders: Record<string, string> = {}) {}

  async request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<ApiResponse> {
    const cookieHeader = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    const response = await fetch(`${this.baseUrl}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...this.defaultHeaders,
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    for (const setCookie of response.headers.getSetCookie()) {
      const [pair] = setCookie.split(";");
      const separator = pair.indexOf("=");
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value === "" || /max-age=0/i.test(setCookie) || /expires=thu, 01 jan 1970/i.test(setCookie)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    return { status: response.status, body: parsed, headers: response.headers };
  }

  get = (path: string, headers?: Record<string, string>) => this.request("GET", path, undefined, headers);
  post = (path: string, body?: unknown, headers?: Record<string, string>) => this.request("POST", path, body ?? {}, headers);
  patch = (path: string, body?: unknown, headers?: Record<string, string>) => this.request("PATCH", path, body ?? {}, headers);
  delete = (path: string, body?: unknown, headers?: Record<string, string>) => this.request("DELETE", path, body ?? {}, headers);

  /** The raw value of the session cookie, if signed in. */
  get sessionId(): string | undefined { return this.cookies.get("dsaflow_sid"); }
  /** A new client that holds a COPY of this client's cookies — i.e. "the same login, on another device". */
  cloneSession(): ApiClient {
    const copy = new ApiClient(this.baseUrl, this.defaultHeaders);
    this.cookies.forEach((value, name) => copy.cookies.set(name, value));
    return copy;
  }
}

export type TestServer = { baseUrl: string; client: (defaultHeaders?: Record<string, string>) => ApiClient; close: () => Promise<void> };

export async function startTestServer(): Promise<TestServer> {
  // Tests must work against an EMPTY database (as in CI), so prepare the schema the same way the server does.
  const database = await import("@workspace/db");
  await database.ensureSchema(database.pool);
  const { default: app } = await import("../app");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    baseUrl,
    client: (defaultHeaders) => new ApiClient(baseUrl, defaultHeaders),
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await removeTestUsers();
      const { pool } = await import("@workspace/db");
      await pool.end();
    },
  };
}

export const uniqueEmail = (tag = "user") => `apitest+${tag}-${randomUUID().slice(0, 8)}@example.test`;
export const PASSWORD = "correct-horse-1";

/** Deletes every user a test created (matched by the reserved email pattern) — cascades to their data. */
export async function removeTestUsers(): Promise<void> {
  const { db, usersTable } = await import("@workspace/db");
  const { like } = await import("drizzle-orm");
  await db.delete(usersTable).where(like(usersTable.email, "apitest+%@example.test"));
}

/** Signs up a brand-new user on `client` and returns their details. */
export async function signUpUser(client: ApiClient, tag = "user", password = PASSWORD) {
  const email = uniqueEmail(tag);
  const response = await client.post("/auth/signup", { name: `Test ${tag}`, email, password });
  if (response.status !== 201) throw new Error(`signup failed in test setup: ${response.status} ${JSON.stringify(response.body)}`);
  return { email, password, user: response.body.user as { id: string; name: string; email: string; emailVerified: boolean } };
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Polls until `predicate` is true (for work the server does in the background, like sending email). */
export async function waitFor<T>(predicate: () => T | undefined | false, timeoutMs = 3000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = predicate();
    if (value) return value;
    if (Date.now() > deadline) throw new Error("waitFor: condition not met in time");
    await wait(25);
  }
}
