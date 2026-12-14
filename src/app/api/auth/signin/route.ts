import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { UserRole, UserStatus } from "@prisma/client";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const signinSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(1, "يرجى إدخال كلمة المرور"),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = rateLimit(`signin:ip:${ip}`, 15, 10 * 60 * 1000);
    if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

    const body = await req.json();
    const parsed = signinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الدخول غير صالحة" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const emailLimit = rateLimit(`signin:email:${email}`, 7, 10 * 60 * 1000);
    if (!emailLimit.ok) return tooManyRequests(emailLimit.retryAfterSec);

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    if (user.status === UserStatus.SUSPENDED) {
      return NextResponse.json(
        { error: "تم إيقاف هذا الحساب من طرف إدارة المنصة" },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    const token = await createSessionToken(user.id, user.role);
    await setSessionCookie(token);

    const redirectTo =
      user.role === UserRole.OWNER
        ? "/owner"
        : user.role === UserRole.TEACHER
          ? "/teacher"
          : "/";

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      redirectTo,
    });
  } catch (err) {
    console.error("Signin error:", err);
    return NextResponse.json({ error: "حدث خطأ أثناء تسجيل الدخول" }, { status: 500 });
  }
}
