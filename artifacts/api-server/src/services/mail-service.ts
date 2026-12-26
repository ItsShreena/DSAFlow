import { logger } from "../lib/logger";

// -----------------------------------------------------------------------
// Outgoing email behind a tiny interface, so the rest of the app never knows
// (or cares) how mail is actually delivered.
//
//  - RESEND_API_KEY + MAIL_FROM set  -> sent through the Resend HTTP API.
//  - otherwise (development)         -> NOT sent: the message is logged so you can click the
//                                       link, and kept in an in-memory outbox for tests.
//  - otherwise (production)          -> NOT sent, and a warning says so (the message body is
//                                       deliberately not logged: it contains a login-grade link).
// -----------------------------------------------------------------------

export type MailMessage = { to: string; subject: string; text: string };

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

const OUTBOX_LIMIT = 50;
const outbox: MailMessage[] = [];

/** Messages "sent" by the development mailer (empty in production). Used by tests. */
export const getOutbox = (): readonly MailMessage[] => outbox;
export const clearOutbox = (): void => { outbox.length = 0; };

const consoleMailer: Mailer = {
  async send(message) {
    if (process.env["NODE_ENV"] === "production") {
      logger.warn({ to: message.to, subject: message.subject }, "Email was NOT sent: no mail provider is configured (set RESEND_API_KEY and MAIL_FROM).");
      return;
    }
    outbox.push(message);
    if (outbox.length > OUTBOX_LIMIT) outbox.shift();
    logger.info({ to: message.to, subject: message.subject }, `Email not sent (development mode). Message:\n${message.text}`);
  },
};

const resendMailer: Mailer = {
  async send(message) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env["RESEND_API_KEY"]}` },
        body: JSON.stringify({ from: process.env["MAIL_FROM"], to: [message.to], subject: message.subject, text: message.text }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`mail provider responded with HTTP ${response.status}`);
    } finally {
      clearTimeout(timeout);
    }
  },
};

function currentMailer(): Mailer {
  return process.env["RESEND_API_KEY"] && process.env["MAIL_FROM"] ? resendMailer : consoleMailer;
}

/** Sends a message, never throwing: a mail failure must not break the request that triggered it. */
export async function sendMail(message: MailMessage): Promise<boolean> {
  try {
    await currentMailer().send(message);
    return true;
  } catch (error) {
    logger.warn({ err: error, to: message.to }, "Could not send email");
    return false;
  }
}
