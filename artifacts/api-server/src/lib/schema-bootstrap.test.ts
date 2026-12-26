import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
// Loaded lazily: the database package refuses to load without DATABASE_URL, and this file must skip cleanly without one.
async function createPool(url: string): Promise<any> {
  return (await import("@workspace/db")).createPool(url);
}
async function ensureSchema(pool: unknown): Promise<void> {
  return (await import("@workspace/db")).ensureSchema(pool as never);
}
type _P = { connect: () => Promise<{ query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>; release: () => void }> };

// These tests create and delete a scratch database, so they never touch the one you use for development.
const BASE = process.env["DATABASE_URL"];
const SCRATCH = "dsaflow_bootstrap_test";
const scratchUrl = BASE ? BASE.replace(/\/[^/?]+(\?.*)?$/, `/${SCRATCH}$1`) : "";
const adminUrl = BASE ? BASE.replace(/\/[^/?]+(\?.*)?$/, "/postgres$1") : "";

async function canCreateDatabase(): Promise<boolean> {
  if (!BASE) return false;
  const admin = await createPool(adminUrl);
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${SCRATCH}`);
    return true;
  } catch {
    return false;
  } finally {
    await admin.end().catch(() => undefined);
  }
}

async function recreateScratch() {
  const admin = await createPool(adminUrl);
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${SCRATCH}`);
  } finally {
    await admin.end();
  }
}

async function dropScratch() {
  const admin = await createPool(adminUrl);
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`);
  } catch { /* best effort */ } finally {
    await admin.end().catch(() => undefined);
  }
}

const columns = async (pool: Pick<_P, "connect">, table: string) => {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position", [table]);
    return rows.map((row: { column_name: string }) => row.column_name);
  } finally {
    client.release();
  }
};

const tables = async (pool: Pick<_P, "connect">) => {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
    return rows.map((row: { table_name: string }) => row.table_name);
  } finally {
    client.release();
  }
};

describe("database schema bootstrap", { skip: BASE ? false : "DATABASE_URL is not set" }, () => {
  let usable = false;
  before(async () => { usable = await canCreateDatabase(); });
  after(async () => { await dropScratch(); });

  test("an empty database gets every table and column the app needs", async (t) => {
    if (!usable) return t.skip("this database user cannot create a scratch database");
    const pool = await createPool(scratchUrl);
    try {
      await ensureSchema(pool);
      assert.deepEqual(await tables(pool), ["activity_days", "problem_progress", "sessions", "users"]);
      assert.deepEqual(await columns(pool, "users"), ["id", "name", "email", "password_hash", "created_at", "email_verified_at"]);
      assert.deepEqual(await columns(pool, "sessions"), ["id", "user_id", "created_at", "expires_at"]);
      assert.deepEqual(await columns(pool, "problem_progress"), ["user_id", "problem_id", "status", "attempts", "first_attempted_at", "solved_at"]);
      assert.deepEqual(await columns(pool, "activity_days"), ["user_id", "date", "problems_attempted", "problems_solved"]);
    } finally {
      await pool.end();
    }
  });

  test("running it again on an up-to-date database changes nothing and does not fail", async (t) => {
    if (!usable) return t.skip("no scratch database");
    const pool = await createPool(scratchUrl);
    try {
      const before = await columns(pool, "users");
      await ensureSchema(pool);
      await ensureSchema(pool);
      assert.deepEqual(await columns(pool, "users"), before);
    } finally {
      await pool.end();
    }
  });

  test("an OLDER database (users table without email_verified_at) is upgraded in place and keeps its rows", async (t) => {
    if (!usable) return t.skip("no scratch database");
    await recreateScratch();
    const old = await createPool(scratchUrl);
    await old.query(`CREATE TABLE users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL UNIQUE, password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`);
    await old.query(`INSERT INTO users (name, email, password_hash) VALUES ('Kept', 'kept@example.test', 'x')`);
    await old.end();
    const pool = await createPool(scratchUrl);
    try {
      await ensureSchema(pool);
      assert.ok((await columns(pool, "users")).includes("email_verified_at"), "the new column was added");
      const client = await pool.connect();
      try {
        const { rows } = await client.query("SELECT name FROM users WHERE email = 'kept@example.test'");
        assert.deepEqual(rows.map((r: { name: string }) => r.name), ["Kept"], "the existing account survived the upgrade");
      } finally { client.release(); }
    } finally {
      await pool.end();
    }
  });

  test("several instances starting at the same moment against an empty database all succeed (no racing)", async (t) => {
    if (!usable) return t.skip("no scratch database");
    await recreateScratch();
    const pools = await Promise.all(Array.from({ length: 5 }, () => createPool(scratchUrl)));
    try {
      await Promise.all(pools.map((pool) => ensureSchema(pool)));
      assert.deepEqual(await tables(pools[0]), ["activity_days", "problem_progress", "sessions", "users"]);
    } finally {
      await Promise.all(pools.map((pool) => pool.end()));
    }
  });
});
