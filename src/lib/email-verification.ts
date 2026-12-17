import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { sendVerificationEmail } from "./email";

export const VERIFICATION_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;

/** Generates a fresh 6-digit code, stores its hash and emails it. */
export async function issueVerificationCode(user: {
  id: string;
  email: string;
  name: string;
}) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = await bcrypt.hash(code, 10);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + VERIFICATION_TTL_MS);

  await prisma.emailVerification.upsert({
    where: { userId: user.id },
    update: { codeHash, expiresAt, attempts: 0, createdAt: now },
    create: { userId: user.id, codeHash, expiresAt },
  });

  const { sent } = await sendVerificationEmail({ to: user.email, name: user.name, code });

  // Local development without an email provider: keep the flow testable.
  const devCode = !sent && process.env.NODE_ENV !== "production" ? code : undefined;
  if (devCode) console.warn(`[dev] Verification code for ${user.email}: ${devCode}`);

  return { sent, devCode };
}
