import type { NextFunction, Request, Response } from "express";
import type { PublicUser } from "@workspace/db";
import { toPublicUser } from "@workspace/db";
import { getUserBySessionId, SESSION_COOKIE_NAME } from "../services/auth-service";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

/**
 * Runs on every request. Looks up the session cookie (if present) and
 * attaches the matching user to `req.user`. Never rejects the request —
 * routes that need a logged-in user use `requireAuth` after this.
 */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (!sessionId) {
    next();
    return;
  }

  try {
    const user = await getUserBySessionId(sessionId);
    if (user) req.user = toPublicUser(user);
  } catch {
    // A DB hiccup here shouldn't take down the whole request — treat as logged out.
  }
  next();
}

/** Route guard: 401s when `attachUser` didn't find a valid session. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "UNAUTHENTICATED", message: "Sign in to continue." });
    return;
  }
  next();
}
