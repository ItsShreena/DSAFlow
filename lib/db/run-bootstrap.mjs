import { pool, ensureSchema } from "@workspace/db";

try {
  await ensureSchema(pool);
  console.log("SUCCESS: Database schema synchronized.");
} catch (error) {
  console.error("DATABASE BOOTSTRAP FAILED:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
