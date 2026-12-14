import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { getTeacherSubscriptionSummary } from "@/lib/subscriptions";

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);

    const [teacher, inquiriesCount, newInquiriesCount, recentInquiries, notifications] =
      await Promise.all([
        prisma.teacherProfile.findUniqueOrThrow({
          where: { id: teacherId },
          include: {
            wilaya: true,
            commune: true,
            subjects: { include: { subject: true } },
            schoolYears: { include: { schoolYear: { include: { educationLevel: true } } } },
            _count: { select: { schedules: true, reviews: true } },
          },
        }),
        prisma.inquiry.count({ where: { teacherId } }),
        prisma.inquiry.count({ where: { teacherId, status: "NEW" } }),
        prisma.inquiry.findMany({
          where: { teacherId },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { subject: true, schoolYear: true },
        }),
        prisma.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

    return NextResponse.json({
      teacher,
      subscriptionSummary,
      stats: {
        profileViews: teacher.profileViews,
        inquiriesCount,
        newInquiriesCount,
        averageRating: teacher.averageRating,
        totalReviews: teacher.totalReviews,
        scheduleSlotsCount: teacher._count.schedules,
      },
      recentInquiries,
      notifications,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/teacher/dashboard error:", err);
    return NextResponse.json({ error: "فشل تحميل لوحة الأستاذ" }, { status: 500 });
  }
}
