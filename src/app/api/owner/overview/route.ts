import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";
import { publicTeacherWhere } from "@/lib/teacher-visibility";
import { PaymentStatus, PlanType, RequestStatus, SubscriptionStatus, UserRole } from "@prisma/client";

export async function GET() {
  try {
    const owner = await requireOwner();
    await syncExpiredSubscriptions();

    const now = new Date();
    const [
      totalTeachers,
      activeTeachers,
      expiredSubscriptionsCount,
      pendingRequestsCount,
      normalUsersCount,
      totalSubscriptions,
      monthlyCount,
      yearlyCount,
      verifiedRevenueAgg,
      pendingReportsCount,
      recentRequests,
      recentPayments,
      notifications,
    ] = await Promise.all([
      prisma.teacherProfile.count(),
      prisma.teacherProfile.count({ where: publicTeacherWhere(now) }),
      prisma.teacherProfile.count({
        where: {
          AND: [
            { subscriptions: { none: { status: SubscriptionStatus.ACTIVE, endDate: { gt: now } } } },
            { OR: [{ trialEndsAt: null }, { trialEndsAt: { lte: now } }] },
          ],
        },
      }),
      prisma.teacherRequest.count({ where: { status: RequestStatus.PENDING } }),
      prisma.user.count({ where: { role: UserRole.NORMAL_USER } }),
      prisma.subscription.count(),
      prisma.subscription.count({ where: { planType: PlanType.MONTHLY } }),
      prisma.subscription.count({ where: { planType: PlanType.YEARLY } }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.VERIFIED },
        _sum: { amount: true },
      }),
      prisma.reviewReport.count({ where: { status: "PENDING" } }),
      prisma.teacherRequest.findMany({
        where: { status: RequestStatus.PENDING },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { user: { select: { name: true, email: true } }, wilaya: true },
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.notification.findMany({
        where: { userId: owner.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalTeachers,
        activeTeachers,
        expiredTeachers: expiredSubscriptionsCount,
        pendingRequestsCount,
        normalUsersCount,
        totalSubscriptions,
        totalRevenue: Number((verifiedRevenueAgg._sum.amount ?? 0).toFixed(2)),
        monthlyCount,
        yearlyCount,
        pendingReportsCount,
      },
      recentRequests,
      recentPayments,
      notifications,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/owner/overview error:", err);
    return NextResponse.json({ error: "فشل تحميل إحصائيات لوحة الأونر" }, { status: 500 });
  }
}
