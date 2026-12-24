import { Router, type IRouter } from "express";
import { AuthError, endSession, logIn, signUp, SESSION_COOKIE_NAME } from "../services/auth-service";
import { requireAuth } from "../middlewares/attach-user";

const router: IRouter = Router();

const SESSION_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days, matches auth-service's session TTL

function setSessionCookie(res: import("express").Response, sessionId: string) {
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env["NODE_ENV"] === "production",
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

router.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ error: "INVALID_INPUT", message: "name, email, and password are required." });
      return;
    }
    const { user, sessionId } = await signUp({ name, email, password });
    setSessionCookie(res, sessionId);
    res.status(201).json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.status).json({ error: "AUTH_ERROR", message: err.message });
      return;
    }
    throw err;
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ error: "INVALID_INPUT", message: "email and password are required." });
      return;
    }
    const { user, sessionId } = await logIn({ email, password });
    setSessionCookie(res, sessionId);
    res.status(200).json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(err.status).json({ error: "AUTH_ERROR", message: err.message });
      return;
    }
    throw err;
  }
});

router.post("/auth/logout", async (req, res) => {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (sessionId) await endSession(sessionId);
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
  res.status(204).send();
});

router.get("/auth/me", requireAuth, (req, res) => {
  res.status(200).json({ user: req.user });
});

export default router;
