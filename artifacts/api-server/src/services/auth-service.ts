import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, and, gt } from "drizzle-orm";
import { db, usersTable, sessionsTable, type User, type PublicUser, toPublicUser } from "@workspace/db";

// -----------------------------------------------------------------------
// Auth service — the only place in the app that touches password hashes
// or session tokens. Routes call these functions; they never run queries
// directly (see routes/auth.ts, middlewares/attach-user.ts).
// -----------------------------------------------------------------------

const BCRYPT_ROUNDS = 12;
export const SESSION_COOKIE_NAME = "dsaflow_sid";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
// A real bcrypt hash of an arbitrary string, compared against when the
// email lookup misses, so failed-login timing doesn't leak whether an
// account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

export type SignupInput = { name: string; email: string; password: string };
export type LoginInput = { email: string; password: string };

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateSignupInput({ name, email, password }: SignupInput): void {
  if (!name.trim()) throw new AuthError("Name is required.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new AuthError("Enter a valid email address.", 400);
  if (password.length < 8) throw new AuthError("Password must be at least 8 characters.", 400);
}

export async function signUp(input: SignupInput): Promise<{ user: PublicUser; sessionId: string; expiresAt: Date }> {
  validateSignupInput(input);
  const email = normalizeEmail(input.email);

  const existing = await db.query.usersTable.findFirst({ where: eq(usersTable.email, email) });
  if (existing) throw new AuthError("An account with that email already exists.", 409);

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const [user] = await db
    .insert(usersTable)
    .values({ name: input.name.trim(), email, passwordHash })
    .returning();
  if (!user) throw new AuthError("Could not create account.", 500);

  const session = await createSession(user.id);
  return { user: toPublicUser(user), ...session };
}

export async function logIn(input: LoginInput): Promise<{ user: PublicUser; sessionId: string; expiresAt: Date }> {
  const email = normalizeEmail(input.email);
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.email, email) });
  // Compare against a dummy hash when the user doesn't exist so the response
  // timing doesn't reveal whether the email is registered.
  const passwordHash = user?.passwordHash ?? DUMMY_HASH;
  const valid = await bcrypt.compare(input.password, passwordHash);
  if (!user || !valid) throw new AuthError("Incorrect email or password.", 401);

  const session = await createSession(user.id);
  return { user: toPublicUser(user), ...session };
}

export async function createSession(userId: string): Promise<{ sessionId: string; expiresAt: Date }> {
  const sessionId = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessionsTable).values({ id: sessionId, userId, expiresAt });
  return { sessionId, expiresAt };
}

export async function endSession(sessionId: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.id, sessionId));
}

export async function getUserBySessionId(sessionId: string): Promise<User | null> {
  const result = await db
    .select({ user: usersTable })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(and(eq(sessionsTable.id, sessionId), gt(sessionsTable.expiresAt, new Date())))
    .limit(1);
  return result[0]?.user ?? null;
}
