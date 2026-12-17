import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { notifyOwners } from "@/lib/notifications";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { MAX_CODE_ATTEMPTS } from "@/lib/email-verification";
import { UserRole, UserStatus } from "@prisma/client";

const schema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  code: z.string().trim().regex(/^\d{6}$/, "كود التحقق يجب أن يتكون من 6 أرقام"),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = rateLimit(`verify:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const emailLimit = rateLimit(`verify:email:${email}`, 10, 15 * 60 * 1000);
    if (!emailLimit.ok) return tooManyRequests(emailLimit.retryAfterSec);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "كود التحقق غير صحيح أو منتهي الصلاحية" }, { status: 400 });
    }
    if (user.emailVerifiedAt) {
      return NextResponse.json(
        { error: "هذا البريد مفعّل مسبقاً. يمكنك تسجيل الدخول." },
        { status: 400 }
      );
    }
    if (user.status === UserStatus.SUSPENDED) {
      return NextResponse.json({ error: "تم إيقاف هذا الحساب من طرف الإدارة" }, { status: 403 });
    }

    const record = await prisma.emailVerification.findUnique({ where: { userId: user.id } });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      if (record) await prisma.emailVerification.delete({ where: { id: record.id } });
      return NextResponse.json(
        { error: "انتهت صلاحية الكود. اطلب كوداً جديداً." },
        { status: 400 }
      );
    }
    if (record.attempts >= MAX_CODE_ATTEMPTS) {
      return NextResponse.json(
        { error: "تجاوزت عدد المحاولات المسموح بها. اطلب كوداً جديداً." },
        { status: 429 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.code, record.codeHash);
    if (!valid) {
      await prisma.emailVerification.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      const attemptsLeft = Math.max(0, MAX_CODE_ATTEMPTS - record.attempts - 1);
      return NextResponse.json(
        { error: "كود التحقق غير صحيح", attemptsLeft },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
      prisma.emailVerification.deleteMany({ where: { userId: user.id } }),
    ]);

    const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    if (settings?.notifyOnNewUser ?? true) {
      await notifyOwners({
        type: "NEW_USER_REGISTERED",
        titleAr: "تسجيل مستخدم جديد",
        titleFr: "Nouvel utilisateur inscrit",
        titleEn: "New user registered",
        bodyAr: `انضم المستخدم ${user.name} (${user.email}) إلى منصة TutorLink.`,
        bodyFr: `${user.name} (${user.email}) vient de s'inscrire sur TutorLink.`,
        bodyEn: `${user.name} (${user.email}) joined TutorLink.`,
        link: "/owner/users",
      });
    }

    const token = await createSessionToken(user.id, user.role, user.tokenVersion);
    await setSessionCookie(token, user.role);

    const redirectTo =
      user.role === UserRole.OWNER
        ? "/owner"
        : user.role === UserRole.TEACHER
          ? "/teacher"
          : "/";

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      redirectTo,
      message: "تم تفعيل حسابك بنجاح",
    });
  } catch (err) {
    console.error("POST /api/auth/verify-email error:", err);
    return NextResponse.json({ error: "تعذر التحقق من الكود" }, { status: 500 });
  }
}
