import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, createSessionToken, requireAuth, setSessionCookie } from "@/lib/auth";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { logLoginAttempt } from "@/lib/security";

const schema = z.object({
  currentPassword: z.string().min(1, "يرجى إدخال كلمة المرور الحالية"),
  newPassword: z
    .string()
    .min(8, "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل")
    .max(100, "كلمة المرور طويلة جداً"),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const ip = getClientIp(req);
    const limit = rateLimit(`change-password:${user.id}:${ip}`, 5, 15 * 60 * 1000);
    if (!limit.ok) return tooManyRequests(limit.retryAfterSec);

    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true, tokenVersion: true },
    });

    if (
      !dbUser?.passwordHash ||
      !(await bcrypt.compare(parsed.data.currentPassword, dbUser.passwordHash))
    ) {
      await logLoginAttempt({
        ip,
        email: user.email,
        reason: "CHANGE_PASSWORD_WRONG_CURRENT",
      });
      return NextResponse.json(
        { error: "كلمة المرور الحالية غير صحيحة" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    const nextVersion = dbUser.tokenVersion + 1;

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, tokenVersion: nextVersion },
    });

    // Keep this device signed in; every other session is now invalid.
    const token = await createSessionToken(user.id, user.role, nextVersion);
    await setSessionCookie(token, user.role);

    return NextResponse.json({ message: "تم تغيير كلمة المرور بنجاح" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "غير مصرح" }, { status: err.status });
    }
    console.error("Change password error:", err);
    return NextResponse.json({ error: "تعذر تغيير كلمة المرور" }, { status: 500 });
  }
}
