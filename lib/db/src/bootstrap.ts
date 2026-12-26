
import type { Pool } from "pg";

// Creates or updates all database tables required by DSAFlow.
// Every statement is idempotent, so it is safe to run on every startup.
// An advisory lock prevents multiple instances from racing during setup.

export const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS users (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     name text NOT NULL,
     email text NOT NULL UNIQUE,
     password_hash text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     email_verified_at timestamptz
   )`,

  // Adds email verification support to databases created before this column.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at timestamptz`,

  `CREATE TABLE IF NOT EXISTS sessions (
     id text PRIMARY KEY,
     user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at timestamptz NOT NULL DEFAULT now(),
     expires_at timestamptz NOT NULL
   )`,

  `CREATE TABLE IF NOT EXISTS problem_progress (
     user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     problem_id text NOT NULL,
     status text NOT NULL,
     attempts integer NOT NULL DEFAULT 0,
     first_attempted_at timestamptz,
     solved_at timestamptz,
     PRIMARY KEY (user_id, problem_id)
   )`,

  `CREATE TABLE IF NOT EXISTS activity_days (
     user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     date date NOT NULL,
     problems_attempted integer NOT NULL DEFAULT 0,
     problems_solved integer NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, date)
   )`,

  `CREATE TABLE IF NOT EXISTS lesson_progress (
     user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     topic_id text NOT NULL,
     lesson_id text NOT NULL,
     completed_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, topic_id, lesson_id)
   )`,
];

/** Ensures all required tables and columns exist. */
export async function ensureSchema(
  pool: Pick<Pool, "connect">,
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('dsaflow-schema'))",
    );

    for (const statement of SCHEMA_STATEMENTS) {
      await client.query(statement);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
