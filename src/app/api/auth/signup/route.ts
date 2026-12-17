import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { notifyOwners } from "@/lib/notifications";
import { UserRole } from "@prisma/client";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const signupSchema = z.object({
  name: z.string().trim().min(2, "الاسم يجب أن يحتوي على حرفين على الأقل").max(80),
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").max(100),
});

export async function POST(req: Request) {
  try {
    const ipLimit = rateLimit(`signup:ip:${getClientIp(req)}`, 10, 60 * 60 * 1000);
    if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "هذا البريد الإلكتروني مسجل مسبقاً" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    // Public signup ALWAYS creates NORMAL_USER — never OWNER or TEACHER
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: UserRole.NORMAL_USER,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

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

    const token = await createSessionToken(user.id, user.role, 0);
    await setSessionCookie(token, user.role);

    return NextResponse.json({ user, redirectTo: "/" }, { status: 201 });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "حدث خطأ أثناء إنشاء الحساب" }, { status: 500 });
  }
}
