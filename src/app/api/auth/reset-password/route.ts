import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { UserRole, UserStatus } from "@prisma/client";

const schema = z.object({
  token: z.string().trim().min(20, "الرابط غير صالح"),
  password: z
    .string()
    .min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل")
    .max(100, "كلمة المرور طويلة جداً"),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = rateLimit(`reset:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.ok) return tooManyRequests(limit.retryAfterSec);

    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { token: parsed.data.token },
      include: { user: { select: { id: true, role: true, status: true, tokenVersion: true } } },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "الرابط انتهت صلاحيته أو مستعمل مسبقاً. يرجى طلب رابط جديد." },
        { status: 400 }
      );
    }

    if (record.user.status === UserStatus.SUSPENDED) {
      return NextResponse.json(
        { error: "تم إيقاف هذا الحساب من طرف إدارة المنصة" },
        { status: 403 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.deleteMany({
        where: { userId: record.userId, usedAt: null },
      }),
    ]);

    const token = await createSessionToken(
      record.user.id,
      record.user.role,
      record.user.tokenVersion + 1
    );
    await setSessionCookie(token, record.user.role);

    const redirectTo =
      record.user.role === UserRole.OWNER
        ? "/owner"
        : record.user.role === UserRole.TEACHER
          ? "/teacher"
          : "/";

    return NextResponse.json({
      message: "تم تعيين كلمة المرور الجديدة بنجاح",
      redirectTo,
    });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ error: "تعذر تعيين كلمة المرور" }, { status: 500 });
  }
}
