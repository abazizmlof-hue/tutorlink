import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { ReportStatus } from "@prisma/client";

async function recalculateTeacherRating(teacherId: string) {
  const stats = await prisma.review.aggregate({
    where: { teacherId, isHidden: false },
    _avg: { rating: true },
    _count: { id: true },
  });
  await prisma.teacherProfile.update({
    where: { id: teacherId },
    data: {
      averageRating: Number((stats._avg.rating || 0).toFixed(2)),
      totalReviews: stats._count.id,
    },
  });
}

export async function GET() {
  try {
    await requireOwner();
    const [reviews, reports] = await Promise.all([
      prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          teacher: { select: { id: true, fullName: true } },
          student: { select: { id: true, name: true, email: true, canReview: true } },
          _count: { select: { reports: true } },
        },
      }),
      prisma.reviewReport.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          reporter: { select: { id: true, name: true, email: true } },
          review: {
            include: {
              teacher: { select: { id: true, fullName: true } },
              student: { select: { id: true, name: true, email: true, canReview: true } },
            },
          },
        },
      }),
    ]);

    return NextResponse.json({ reviews, reports });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل التقييمات والبلاغات" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireOwner();
    const body = await req.json();

    if (body.type === "TOGGLE_HIDE" && body.reviewId) {
      const review = await prisma.review.findUnique({ where: { id: String(body.reviewId) } });
      if (!review) return NextResponse.json({ error: "التقييم غير موجود" }, { status: 404 });

      await prisma.review.update({
        where: { id: review.id },
        data: { isHidden: !review.isHidden },
      });
      await recalculateTeacherRating(review.teacherId);
      return NextResponse.json({ message: "تم تحديث حالة التقييم" });
    }

    if (body.type === "RESOLVE_REPORT" && body.reportId) {
      const status =
        body.status === ReportStatus.DISMISSED ? ReportStatus.DISMISSED : ReportStatus.RESOLVED;
      const report = await prisma.reviewReport.update({
        where: { id: String(body.reportId) },
        data: {
          status,
          ownerNote: String(body.ownerNote || ""),
          resolvedAt: new Date(),
        },
        include: { review: true },
      });

      if (body.hideReview && report.review) {
        await prisma.review.update({
          where: { id: report.review.id },
          data: { isHidden: true },
        });
        await recalculateTeacherRating(report.review.teacherId);
      }

      if (body.banReviewer && report.review) {
        await prisma.user.update({
          where: { id: report.review.studentId },
          data: { canReview: false },
        });
      }

      return NextResponse.json({ message: "تمت معالجة البلاغ" });
    }

    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تنفيذ العملية" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await requireOwner();
    const { searchParams } = new URL(req.url);
    const reviewId = searchParams.get("reviewId");
    if (!reviewId) {
      return NextResponse.json({ error: "معرف التقييم مطلوب" }, { status: 400 });
    }

    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      return NextResponse.json({ error: "التقييم غير موجود" }, { status: 404 });
    }

    await prisma.review.delete({ where: { id: reviewId } });
    await recalculateTeacherRating(review.teacherId);

    return NextResponse.json({ message: "تم حذف التقييم نهائياً" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر حذف التقييم" }, { status: 500 });
  }
}
