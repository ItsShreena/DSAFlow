import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { attachUser } from "./middlewares/attach-user";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// `credentials: true` lets the browser send/receive the session cookie.
// Cookie-credentialed requests can't use a wildcard origin, so the allowed
// origin is reflected from the request itself; restrict via WEB_ORIGIN in
// front of this server (e.g. a proxy/allowlist) for stricter production use.
app.use(
  cors({
    origin: process.env["WEB_ORIGIN"] ? process.env["WEB_ORIGIN"].split(",") : true,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);

app.use("/api", router);

// Minimal JSON error handler so API failures return structured JSON instead
// of Express's default HTML error page.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) return;

  // express.json() throws a SyntaxError (with a `status`/`statusCode` of 400)
  // when the request body isn't valid JSON — that's a client mistake, not a
  // server failure, so it shouldn't be reported as a 500.
  const isBodyParseError = err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400;
  if (isBodyParseError) {
    res.status(400).json({ error: "INVALID_INPUT", message: "Request body must be valid JSON." });
    return;
  }

  req.log?.error({ err }, "Unhandled error");
  res.status(500).json({ error: "INTERNAL_ERROR", message: "Something went wrong." });
});

export default app;
