
import { Router, type IRouter } from "express";
import {
  AuthError,
  endSession,
  logIn,
  signUp,
  SESSION_COOKIE_NAME,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  deleteAccount,
} from "../services/auth-service";
import { requireAuth } from "../middlewares/attach-user";

const router: IRouter = Router();

const SESSION_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function setSessionCookie(
  res: import("express").Response,
  sessionId: string,
) {
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env["NODE_ENV"] === "production",
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

function clearSessionCookie(res: import("express").Response) {
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
}

function handleAuthError(
  err: unknown,
  res: import("express").Response,
): boolean {
  if (err instanceof AuthError) {
    res.status(err.status).json({
      error: "AUTH_ERROR",
      message: err.message,
    });
    return true;
  }

  return false;
}

// -----------------------------------------------------------------------
// Signup
// -----------------------------------------------------------------------

router.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({
        error: "INVALID_INPUT",
        message: "name, email, and password are required.",
      });
      return;
    }

    const { user, sessionId } = await signUp({
      name,
      email,
      password,
    });

    setSessionCookie(res, sessionId);
    res.status(201).json({ user });
  } catch (err) {
    if (handleAuthError(err, res)) return;
    throw err;
  }
});

// -----------------------------------------------------------------------
// Login
// -----------------------------------------------------------------------

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({
        error: "INVALID_INPUT",
        message: "email and password are required.",
      });
      return;
    }

    const { user, sessionId } = await logIn({
      email,
      password,
    });

    setSessionCookie(res, sessionId);
    res.status(200).json({ user });
  } catch (err) {
    if (handleAuthError(err, res)) return;
    throw err;
  }
});

// -----------------------------------------------------------------------
// Logout and current user
// -----------------------------------------------------------------------

router.post("/auth/logout", async (req, res) => {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME] as
    | string
    | undefined;

  if (sessionId) await endSession(sessionId);

  clearSessionCookie(res);
  res.status(204).send();
});

router.get("/auth/me", requireAuth, (req, res) => {
  res.status(200).json({ user: req.user });
});

// -----------------------------------------------------------------------
// Email verification
// -----------------------------------------------------------------------

router.post("/auth/verify-email", async (req, res) => {
  try {
    const { token } = req.body ?? {};

    if (typeof token !== "string" || !token) {
      res.status(400).json({
        error: "INVALID_INPUT",
        message: "A verification token is required.",
      });
      return;
    }

    await verifyEmail(token);
    res.status(204).send();
  } catch (err) {
    if (handleAuthError(err, res)) return;
    throw err;
  }
});

router.post(
  "/auth/resend-verification",
  requireAuth,
  async (req, res) => {
    try {
      await resendVerification(req.user!.id);
      res.status(204).send();
    } catch (err) {
      if (handleAuthError(err, res)) return;
      throw err;
    }
  },
);

// -----------------------------------------------------------------------
// Forgot and reset password
// -----------------------------------------------------------------------

router.post("/auth/forgot-password", async (req, res) => {
  const { email } = req.body ?? {};

  if (
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    res.status(400).json({
      error: "INVALID_INPUT",
      message: "Enter a valid email address.",
    });
    return;
  }

  try {
    await forgotPassword(email);

    // Identical response for existing and non-existing accounts.
    res.status(202).json({
      message: "If an account exists for that email, a reset link will be sent.",
    });
  } catch (err) {
    if (handleAuthError(err, res)) return;
    throw err;
  }
});

router.post("/auth/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body ?? {};

    if (
      typeof token !== "string" ||
      !token ||
      typeof newPassword !== "string"
    ) {
      res.status(400).json({
        error: "INVALID_INPUT",
        message: "A token and new password are required.",
      });
      return;
    }

    await resetPassword(token, newPassword);
    res.status(204).send();
  } catch (err) {
    if (handleAuthError(err, res)) return;
    throw err;
  }
});

// -----------------------------------------------------------------------
// Change password
// -----------------------------------------------------------------------

router.post(
  "/auth/change-password",
  requireAuth,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};

      if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string"
      ) {
        res.status(400).json({
          error: "INVALID_INPUT",
          message: "Current and new passwords are required.",
        });
        return;
      }

      await changePassword(
        req.user!.id,
        currentPassword,
        newPassword,
      );

      res.status(204).send();
    } catch (err) {
      if (handleAuthError(err, res)) return;
      throw err;
    }
  },
);

// -----------------------------------------------------------------------
// Delete account
// -----------------------------------------------------------------------

router.delete(
  "/auth/account",
  requireAuth,
  async (req, res) => {
    try {
      const { password } = req.body ?? {};

      if (typeof password !== "string" || !password) {
        res.status(400).json({
          error: "INVALID_INPUT",
          message: "Password is required.",
        });
        return;
      }

      await deleteAccount(req.user!.id, password);

      clearSessionCookie(res);
      res.status(204).send();
    } catch (err) {
      if (handleAuthError(err, res)) return;
      throw err;
    }
  },
);

export default router;
