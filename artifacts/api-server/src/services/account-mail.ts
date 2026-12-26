import { sendMail } from "./mail-service";

// The wording and links of the emails the account features send.

/** Where emailed links should point: APP_URL, else the first WEB_ORIGIN, else the local dev app. */
export function appBaseUrl(): string {
  const configured = process.env["APP_URL"] ?? (process.env["WEB_ORIGIN"] ?? "").split(",")[0]?.trim();
  return (configured || "http://localhost:5173").replace(/\/$/, "");
}

export function sendPasswordResetEmail(to: string, name: string, token: string): Promise<boolean> {
  const link = `${appBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: "Reset your DSAFlow password",
    text: `Hi ${name},\n\nSomeone (hopefully you) asked to reset the password for your DSAFlow account.\n\nChoose a new password here (the link works once and expires in 1 hour):\n${link}\n\nIf you didn't ask for this, you can ignore this email — your password stays the same.\n\n— DSAFlow`,
  });
}

export function sendVerificationEmail(to: string, name: string, token: string): Promise<boolean> {
  const link = `${appBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: "Confirm your email for DSAFlow",
    text: `Hi ${name},\n\nPlease confirm that this is your email address for DSAFlow:\n${link}\n\nThe link expires in 24 hours. You can use DSAFlow without confirming; this just marks your address as verified.\n\n— DSAFlow`,
  });
}
