import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { getTeacherSubscriptionSummary } from "@/lib/subscriptions";

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);
    const [subscriptions, payments, pendingRequests, reviews] = await Promise.all([
      prisma.subscription.findMany({
        where: { teacherId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.teacherRequest.findMany({
        where: { userId: user.id, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.findMany({
        where: { teacherId, isHidden: false },
        orderBy: { createdAt: "desc" },
        include: { student: { select: { id: true, name: true } } },
      }),
    ]);

    return NextResponse.json({
      subscriptionSummary,
      subscriptions,
      payments,
      pendingRequests,
      reviews,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل بيانات الاشتراك" }, { status: 500 });
  }
}
