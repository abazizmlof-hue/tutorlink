import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const inquirySchema = z.object({
  senderName: z.string().trim().min(2, "يرجى كتابة الاسم").max(80),
  senderPhone: z.string().trim().min(8, "رقم الهاتف مطلوب (8 أرقام على الأقل)").max(30),
  shareContactConsent: z.boolean().default(true),
  subjectId: z.string().min(1, "يرجى اختيار المادة"),
  schoolYearId: z.string().min(1, "يرجى اختيار السنة الدراسية"),
  wilayaId: z.string().min(1, "يرجى اختيار الولاية"),
  communeId: z.string().min(1, "يرجى اختيار البلدية"),
  message: z.string().trim().min(10, "يرجى كتابة رسالة لا تقل عن 10 أحرف").max(1500),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: teacherId } = await context.params;

    // No account needed: the person may submit as a guest.
    const sessionUser = await getSessionUser();

    const now = new Date();
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: {
        id: true,
        userId: true,
        fullName: true,
        isSearchVisible: true,
        trialEndsAt: true,
        subscriptions: {
          where: { status: "ACTIVE", endDate: { gt: now } },
          select: { id: true },
          take: 1,
        },
      },
    });

    const isAvailable =
      teacher &&
      teacher.isSearchVisible &&
      (teacher.subscriptions.length > 0 || Boolean(teacher.trialEndsAt && teacher.trialEndsAt > now));

    if (!teacher || !isAvailable) {
      return NextResponse.json({ error: "الأستاذ غير متاح لاستقبال التقديمات" }, { status: 404 });
    }

    const ip = getClientIp(req);
    const ipLimit = rateLimit(`submit:ip:${ip}`, 15, 60 * 60 * 1000);
    if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

    const body = await req.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التقديم غير صالحة" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const inquiry = await prisma.inquiry.create({
      data: {
        teacherId: teacher.id,
        studentId: sessionUser?.id ?? null,
        senderName: data.senderName,
        senderEmail: "",
        senderPhone: data.shareContactConsent ? data.senderPhone : "",
        shareContactConsent: data.shareContactConsent,
        subjectId: data.subjectId,
        schoolYearId: data.schoolYearId,
        wilayaId: data.wilayaId,
        communeId: data.communeId,
        message: data.message,
      },
    });

    await createNotification({
      userId: teacher.userId,
      type: "NEW_INQUIRY",
      titleAr: "تقديم جديد من تلميذ/ولي أمر",
      titleFr: "Nouvelle demande",
      titleEn: "New student request",
      bodyAr: `أرسل ${data.senderName} تقديماً جديداً عبر ملفك الشخصي.`,
      bodyFr: `${data.senderName} vous a envoyé une nouvelle demande.`,
      bodyEn: `${data.senderName} sent you a new request.`,
      link: "/teacher/inquiries",
    });

    return NextResponse.json({ inquiry, message: "تم إرسال تقديمك بنجاح" }, { status: 201 });
  } catch (err) {
    console.error("POST /api/teachers/[id]/inquiries error:", err);
    return NextResponse.json({ error: "تعذر إرسال التقديم" }, { status: 500 });
  }
}
