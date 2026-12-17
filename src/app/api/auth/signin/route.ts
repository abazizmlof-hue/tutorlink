import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { UserRole, UserStatus } from "@prisma/client";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getActiveBlock, getLoginLock, logLoginAttempt, recordFailedLogin } from "@/lib/security";

const signinSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(1, "يرجى إدخال كلمة المرور"),
});

const INVALID_MSG = "البريد الإلكتروني أو كلمة المرور غير صحيحة";

function lockedResponse(retryAfterSec: number) {
  return NextResponse.json(
    {
      error: `تم قفل تسجيل الدخول مؤقتاً بسبب محاولات فاشلة متكررة. أعد المحاولة بعد ${retryAfterSec} ثانية.`,
      code: "LOGIN_LOCKED",
      retryAfterSec,
    },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
  );
}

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

    const block = await getActiveBlock(ip, email);
    if (block) {
      await logLoginAttempt({ ip, email, reason: "BLOCKED" });
      return NextResponse.json(
        { error: "تم حظر هذا العنوان أو الحساب. تواصل مع إدارة المنصة." },
        { status: 403 }
      );
    }

    const lock = await getLoginLock(ip, email);
    if (lock.locked) {
      await logLoginAttempt({ ip, email, reason: "LOCKED" });
      return lockedResponse(lock.retryAfterSec);
    }

    const emailLimit = rateLimit(`signin:email:${email}`, 7, 10 * 60 * 1000);
    if (!emailLimit.ok) return tooManyRequests(emailLimit.retryAfterSec);

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      await recordFailedLogin(ip, email, user ? "NO_PASSWORD" : "UNKNOWN_EMAIL");
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
    }

    if (user.status === UserStatus.SUSPENDED) {
      await logLoginAttempt({ ip, email, reason: "SUSPENDED" });
      return NextResponse.json(
        { error: "تم إيقاف هذا الحساب من طرف إدارة المنصة" },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!isValid) {
      await recordFailedLogin(ip, email, "WRONG_PASSWORD");
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
    }

    if (!user.emailVerifiedAt) {
      return NextResponse.json(
        {
          error: "يجب تفعيل بريدك الإلكتروني أولاً. أدخل كود التحقق المرسل إليك.",
          code: "EMAIL_NOT_VERIFIED",
          email,
        },
        { status: 403 }
      );
    }

    if (user.role === UserRole.OWNER) {
      await logLoginAttempt({ ip, email, success: true, reason: "OWNER_LOGIN_OK" });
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
