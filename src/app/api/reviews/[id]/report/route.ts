import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { notifyOwners } from "@/lib/notifications";

const reportSchema = z.object({
  reason: z.string().trim().min(5, "يرجى توضيح سبب البلاغ").max(500),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: reviewId } = await context.params;

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: { teacher: { select: { fullName: true } } },
    });

    if (!review) {
      return NextResponse.json({ error: "التقييم غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "سبب البلاغ غير صالح" },
        { status: 400 }
      );
    }

    const report = await prisma.reviewReport.create({
      data: {
        reviewId,
        reporterId: user.id,
        reason: parsed.data.reason,
      },
    });

    await notifyOwners({
      type: "NEW_REVIEW_REPORT",
      titleAr: "بلاغ جديد على تقييم",
      titleFr: "Nouveau signalement d'avis",
      titleEn: "New review abuse report",
      bodyAr: `أبلغ ${user.name} عن تعليق في ملف الأستاذ ${review.teacher.fullName}.`,
      bodyFr: `${user.name} a signalé un avis sur ${review.teacher.fullName}.`,
      bodyEn: `${user.name} reported a review on ${review.teacher.fullName}'s profile.`,
      link: "/owner/reviews",
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "يجب تسجيل الدخول للإبلاغ" }, { status: err.status });
    }
    console.error("POST report error:", err);
    return NextResponse.json({ error: "تعذر إرسال البلاغ" }, { status: 500 });
  }
}
