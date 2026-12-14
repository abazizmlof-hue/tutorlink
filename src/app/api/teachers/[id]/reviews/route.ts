import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "يرجى كتابة تعليق لا يقل عن 5 أحرف").max(800),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: teacherId } = await context.params;

    if (!user.canReview) {
      return NextResponse.json(
        { error: "تم تقييد صلاحية إضافة التقييمات لهذا الحساب" },
        { status: 403 }
      );
    }

    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { id: true, userId: true },
    });

    if (!teacher) {
      return NextResponse.json({ error: "الأستاذ غير موجود" }, { status: 404 });
    }

    if (teacher.userId === user.id) {
      return NextResponse.json({ error: "لا يمكنك تقييم نفسك" }, { status: 400 });
    }

    // Prevent duplicate reviews
    const existing = await prisma.review.findUnique({
      where: {
        teacherId_studentId: {
          teacherId,
          studentId: user.id,
        },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "لقد قمت بتقييم هذا الأستاذ مسبقاً" }, { status: 409 });
    }

    // Require verified interaction (sent inquiry to this teacher)
    const interaction = await prisma.inquiry.findFirst({
      where: { teacherId, studentId: user.id },
      select: { id: true },
    });
    if (!interaction) {
      return NextResponse.json(
        { error: "التقييم متاح فقط للحسابات التي تواصلت مع الأستاذ عبر المنصة أولاً" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التقييم غير صالحة" },
        { status: 400 }
      );
    }

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          teacherId,
          studentId: user.id,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
          isVerifiedInteraction: true,
        },
        include: {
          student: { select: { id: true, name: true, avatarUrl: true } },
        },
      });

      const stats = await tx.review.aggregate({
        where: { teacherId, isHidden: false },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.teacherProfile.update({
        where: { id: teacherId },
        data: {
          averageRating: Number((stats._avg.rating || 0).toFixed(2)),
          totalReviews: stats._count.id,
        },
      });

      return created;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "يجب تسجيل الدخول لإضافة تقييم" }, { status: err.status });
    }
    console.error("POST review error:", err);
    return NextResponse.json({ error: "تعذر إضافة التقييم" }, { status: 500 });
  }
}
