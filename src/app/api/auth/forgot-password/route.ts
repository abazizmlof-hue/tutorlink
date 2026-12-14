import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
});

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = rateLimit(`forgot:ip:${ip}`, 5, 15 * 60 * 1000);
    if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البريد الإلكتروني غير صالح" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const emailLimit = rateLimit(`forgot:email:${email}`, 3, 60 * 60 * 1000);
    if (!emailLimit.ok) return tooManyRequests(emailLimit.retryAfterSec);

    const genericMessage =
      "إذا كان هذا البريد مسجلاً في المنصة، فسيتم إرسال رابط إعادة التعيين إليه.";

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, passwordHash: true },
    });

    // Always answer the same way, so nobody can probe which emails are registered.
    if (!user || !user.passwordHash) {
      return NextResponse.json({ message: genericMessage });
    }

    const token = crypto.randomBytes(32).toString("hex");

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
      prisma.passwordResetToken.create({
        data: {
          token,
          userId: user.id,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        },
      }),
    ]);

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;
    const resetUrl = `${origin}/auth/reset-password?token=${token}`;

    const { sent } = await sendPasswordResetEmail({
      to: email,
      name: user.name,
      resetUrl,
    });

    // Local development without an email provider: the link must still reach
    // the person running the site, so the page shows it directly.
    const showLink = !sent && process.env.NODE_ENV !== "production";

    return NextResponse.json({
      message: sent ? genericMessage : genericMessage,
      devResetUrl: showLink ? resetUrl : undefined,
      emailSent: sent,
    });
  } catch (err) {
    console.error("POST /api/auth/forgot-password error:", err);
    return NextResponse.json({ error: "تعذر تنفيذ الطلب" }, { status: 500 });
  }
}
