import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { issueVerificationCode, RESEND_COOLDOWN_MS } from "@/lib/email-verification";

const schema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
});

const GENERIC_MESSAGE = "إذا كان البريد مسجلاً وغير مفعّل، فسيتم إرسال كود تحقق جديد إليه.";

export async function POST(req: Request) {
  try {
    const ipLimit = rateLimit(`resend:ip:${getClientIp(req)}`, 10, 15 * 60 * 1000);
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
    const emailLimit = rateLimit(`resend:email:${email}`, 3, 15 * 60 * 1000);
    if (!emailLimit.ok) return tooManyRequests(emailLimit.retryAfterSec);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, emailVerifiedAt: true },
    });

    if (!user || user.emailVerifiedAt) {
      return NextResponse.json({ message: GENERIC_MESSAGE });
    }

    const existing = await prisma.emailVerification.findUnique({
      where: { userId: user.id },
      select: { createdAt: true },
    });
    const since = existing ? Date.now() - existing.createdAt.getTime() : Infinity;
    if (since < RESEND_COOLDOWN_MS) {
      return tooManyRequests(Math.ceil((RESEND_COOLDOWN_MS - since) / 1000));
    }

    const { sent, devCode } = await issueVerificationCode(user);
    if (!sent && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "تعذر إرسال الكود حالياً. حاول لاحقاً." },
        { status: 502 }
      );
    }

    return NextResponse.json({ message: GENERIC_MESSAGE, devCode });
  } catch (err) {
    console.error("POST /api/auth/resend-verification error:", err);
    return NextResponse.json({ error: "تعذر إرسال كود التحقق" }, { status: 500 });
  }
}
