
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import {
  db,
  usersTable,
  sessionsTable,
  type User,
  type PublicUser,
  toPublicUser,
} from "@workspace/db";
import {
  fingerprint,
  getTokenService,
} from "./token-service";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./account-mail";

// -----------------------------------------------------------------------
// Authentication and account services.
// Password hashes and session tokens are handled only in this file.
// -----------------------------------------------------------------------

const BCRYPT_ROUNDS = 12;
export const SESSION_COOKIE_NAME = "dsaflow_sid";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

const DUMMY_HASH = bcrypt.hashSync(
  "not-a-real-password",
  BCRYPT_ROUNDS,
);

export type SignupInput = {
  name: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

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

function validatePassword(password: string): void {
  if (password.length < 8 || password.length > 128) {
    throw new AuthError(
      "Password must be between 8 and 128 characters.",
      400,
    );
  }
}

function validateSignupInput(input: SignupInput): void {
  if (!input.name.trim()) {
    throw new AuthError("Name is required.", 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    throw new AuthError("Enter a valid email address.", 400);
  }

  validatePassword(input.password);
}

function tokenService() {
  return getTokenService();
}

// -----------------------------------------------------------------------
// Signup and login
// -----------------------------------------------------------------------

export async function signUp(
  input: SignupInput,
): Promise<{
  user: PublicUser;
  sessionId: string;
  expiresAt: Date;
}> {
  validateSignupInput(input);

  const email = normalizeEmail(input.email);

  const existing = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (existing) {
    throw new AuthError(
      "An account with that email already exists.",
      409,
    );
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    BCRYPT_ROUNDS,
  );

  const [user] = await db
    .insert(usersTable)
    .values({
      name: input.name.trim(),
      email,
      passwordHash,
    })
    .returning();

  if (!user) {
    throw new AuthError("Could not create account.", 500);
  }

  const session = await createSession(user.id);

  const tokens = tokenService();

  if (tokens) {
    const verificationToken = tokens.create(
      "email-verify",
      user.id,
      EMAIL_VERIFY_TTL_MS,
      fingerprint(user.email),
    );

    await sendVerificationEmail(
      user.email,
      user.name,
      verificationToken,
    );
  }

  return {
    user: toPublicUser(user),
    ...session,
  };
}

export async function logIn(
  input: LoginInput,
): Promise<{
  user: PublicUser;
  sessionId: string;
  expiresAt: Date;
}> {
  const email = normalizeEmail(input.email);

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  const passwordHash = user?.passwordHash ?? DUMMY_HASH;
  const valid = await bcrypt.compare(
    input.password,
    passwordHash,
  );

  if (!user || !valid) {
    throw new AuthError(
      "Incorrect email or password.",
      401,
    );
  }

  const session = await createSession(user.id);

  return {
    user: toPublicUser(user),
    ...session,
  };
}

// -----------------------------------------------------------------------
// Sessions
// -----------------------------------------------------------------------

export async function createSession(
  userId: string,
): Promise<{ sessionId: string; expiresAt: Date }> {
  const sessionId = randomBytes(32).toString("hex");

  const expiresAt = new Date(
    Date.now() + SESSION_TTL_MS,
  );

  await db.insert(sessionsTable).values({
    id: sessionId,
    userId,
    expiresAt,
  });

  return { sessionId, expiresAt };
}

export async function endSession(
  sessionId: string,
): Promise<void> {
  await db
    .delete(sessionsTable)
    .where(eq(sessionsTable.id, sessionId));
}

export async function getUserBySessionId(
  sessionId: string,
): Promise<User | null> {
  const result = await db
    .select({ user: usersTable })
    .from(sessionsTable)
    .innerJoin(
      usersTable,
      eq(sessionsTable.userId, usersTable.id),
    )
    .where(
      and(
        eq(sessionsTable.id, sessionId),
        gt(sessionsTable.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return result[0]?.user ?? null;
}

// -----------------------------------------------------------------------
// Email verification
// -----------------------------------------------------------------------

export async function resendVerification(
  userId: string,
): Promise<void> {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user || user.emailVerifiedAt) return;

  const tokens = tokenService();

  if (!tokens) return;

  const token = tokens.create(
    "email-verify",
    user.id,
    EMAIL_VERIFY_TTL_MS,
    fingerprint(user.email),
  );

  await sendVerificationEmail(
    user.email,
    user.name,
    token,
  );
}

export async function verifyEmail(
  token: unknown,
): Promise<void> {
  const tokens = tokenService();

  if (!tokens) {
    throw new AuthError("Invalid or expired verification link.", 400);
  }

  const claim = tokens.peek(token, "email-verify");

  if (!claim) {
    throw new AuthError("Invalid or expired verification link.", 400);
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, claim.userId),
  });

  if (!user) {
    throw new AuthError("Invalid or expired verification link.", 400);
  }

  if (!tokens.verify(
    token,
    "email-verify",
    fingerprint(user.email),
  )) {
    throw new AuthError("Invalid or expired verification link.", 400);
  }

  // Reusing a valid verification link is harmless.
  if (user.emailVerifiedAt) return;

  await db
    .update(usersTable)
    .set({ emailVerifiedAt: new Date() })
    .where(
      and(
        eq(usersTable.id, user.id),
        eq(usersTable.email, user.email),
      ),
    );
}

// -----------------------------------------------------------------------
// Forgot and reset password
// -----------------------------------------------------------------------

export async function forgotPassword(
  emailInput: string,
): Promise<void> {
  const email = normalizeEmail(emailInput);

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  // Unknown accounts deliberately receive no email.
  // The route returns the same response for both cases.
  if (!user) return;

  const tokens = tokenService();

  if (!tokens) return;

  const token = tokens.create(
    "password-reset",
    user.id,
    PASSWORD_RESET_TTL_MS,
    fingerprint(user.passwordHash),
  );

  await sendPasswordResetEmail(
    user.email,
    user.name,
    token,
  );
}

export async function resetPassword(
  token: unknown,
  newPassword: string,
): Promise<void> {
  validatePassword(newPassword);

  const tokens = tokenService();

  if (!tokens) {
    throw new AuthError("Invalid or expired reset link.", 400);
  }

  const claim = tokens.peek(token, "password-reset");

  if (!claim) {
    throw new AuthError("Invalid or expired reset link.", 400);
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, claim.userId),
  });

  if (!user) {
    throw new AuthError("Invalid or expired reset link.", 400);
  }

  const oldHash = user.passwordHash;

  if (!tokens.verify(
    token,
    "password-reset",
    fingerprint(oldHash),
  )) {
    throw new AuthError("Invalid or expired reset link.", 400);
  }

  const newHash = await bcrypt.hash(
    newPassword,
    BCRYPT_ROUNDS,
  );

  await db.transaction(async (tx) => {
    // Conditional update prevents the same reset token from succeeding
    // twice, including when requests arrive concurrently.
    const updated = await tx
      .update(usersTable)
      .set({ passwordHash: newHash })
      .where(
        and(
          eq(usersTable.id, user.id),
          eq(usersTable.passwordHash, oldHash),
        ),
      )
      .returning({ id: usersTable.id });

    if (updated.length === 0) {
      throw new AuthError("Invalid or expired reset link.", 400);
    }

    await tx
      .delete(sessionsTable)
      .where(eq(sessionsTable.userId, user.id));
  });
}

// -----------------------------------------------------------------------
// Change password
// -----------------------------------------------------------------------

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  validatePassword(newPassword);

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user) {
    throw new AuthError("Account not found.", 404);
  }

  const valid = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!valid) {
    throw new AuthError("Current password is incorrect.", 400);
  }

  const newHash = await bcrypt.hash(
    newPassword,
    BCRYPT_ROUNDS,
  );

  const updated = await db
    .update(usersTable)
    .set({ passwordHash: newHash })
    .where(
      and(
        eq(usersTable.id, user.id),
        eq(usersTable.passwordHash, user.passwordHash),
      ),
    )
    .returning({ id: usersTable.id });

  if (updated.length === 0) {
    throw new AuthError(
      "Password was changed by another request. Please try again.",
      409,
    );
  }
}

// -----------------------------------------------------------------------
// Account deletion
// -----------------------------------------------------------------------

export async function deleteAccount(
  userId: string,
  password: string,
): Promise<void> {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user) {
    throw new AuthError("Account not found.", 404);
  }

  const valid = await bcrypt.compare(
    password,
    user.passwordHash,
  );

  if (!valid) {
    throw new AuthError("Incorrect password.", 400);
  }

  const deleted = await db
    .delete(usersTable)
    .where(
      and(
        eq(usersTable.id, userId),
        eq(usersTable.passwordHash, user.passwordHash),
      ),
    )
    .returning({ id: usersTable.id });

  if (deleted.length === 0) {
    throw new AuthError(
      "Account could not be deleted. Please try again.",
      409,
    );
  }
}
