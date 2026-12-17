import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { issueVerificationCode } from "@/lib/email-verification";

const signupSchema = z.object({
  name: z.string().trim().min(2, "الاسم يجب أن يحتوي على حرفين على الأقل").max(80),
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").max(100),
});

const SEND_FAILED = "تعذر إرسال كود التحقق إلى بريدك. حاول مرة أخرى.";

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
    if (existing?.emailVerifiedAt) {
      return NextResponse.json(
        { error: "هذا البريد الإلكتروني مسجل مسبقاً" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    // Public signup ALWAYS creates NORMAL_USER — never OWNER or TEACHER.
    // Existing unverified accounts are updated so a failed first attempt can be retried.
    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: { name: parsed.data.name, passwordHash },
          select: { id: true, name: true, email: true },
        })
      : await prisma.user.create({
          data: {
            name: parsed.data.name,
            email,
            passwordHash,
            role: UserRole.NORMAL_USER,
          },
          select: { id: true, name: true, email: true },
        });

    const { sent, devCode } = await issueVerificationCode(user);
    if (!sent && process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: SEND_FAILED }, { status: 502 });
    }

    return NextResponse.json(
      {
        pendingVerification: true,
        email: user.email,
        message: "أرسلنا كود التحقق المكون من 6 أرقام إلى بريدك الإلكتروني.",
        devCode,
      },
      { status: existing ? 200 : 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "حدث خطأ أثناء إنشاء الحساب" }, { status: 500 });
  }
}
