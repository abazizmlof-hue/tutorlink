import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { applyRequestToProfile } from "@/lib/teacher-request";
import { PaymentStatus, SubscriptionStatus, UserRole } from "@prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireOwner();
    const { id } = await context.params;
    const body = await req.json();
    const action = String(body.action || "").toUpperCase();

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { user: true, teacher: { include: { user: true } }, subscription: true, request: { include: { user: true } } },
    });

    if (!payment) {
      return NextResponse.json({ error: "الدفعة غير موجودة" }, { status: 404 });
    }

    const now = new Date();

    if (action === "VERIFY") {
      if (payment.status === PaymentStatus.VERIFIED) {
        return NextResponse.json({ error: "تم التحقق من هذه الدفعة مسبقاً" }, { status: 400 });
      }

      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id },
          data: { status: PaymentStatus.VERIFIED, verifiedAt: now },
        });

        // If linked to subscription, activate it
        if (payment.subscription) {
          const durationDays = payment.planType === "YEARLY" ? 365 : 30;
          const baseDate = payment.subscription.endDate > now ? payment.subscription.endDate : now;
          const newEndDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

          await tx.subscription.update({
            where: { id: payment.subscription.id },
            data: { status: SubscriptionStatus.ACTIVE, endDate: newEndDate },
          });

          await tx.teacherProfile.update({
            where: { id: payment.teacherId! },
            data: { isSearchVisible: true },
          });
        }

        // If linked to teacher request, approve it
        if (payment.request) {
          await tx.teacherRequest.update({
            where: { id: payment.request.id },
            data: { status: "APPROVED", reviewedAt: now },
          });

          // Create teacher profile if doesn't exist
          let teacherProfile = await tx.teacherProfile.findUnique({
            where: { userId: payment.request.userId },
          });

          if (!teacherProfile) {
            teacherProfile = await tx.teacherProfile.create({
              data: {
                userId: payment.request.userId,
                fullName: payment.request.fullName,
                phone: payment.request.phone,
                contactEmail: payment.request.user.email,
                bio: payment.request.bio,
                wilayaId: payment.request.wilayaId,
                communeId: payment.request.communeId,
                isSearchVisible: true,
              },
            });
          } else {
            teacherProfile = await tx.teacherProfile.update({
              where: { id: teacherProfile.id },
              data: { isSearchVisible: true },
            });
          }

          await applyRequestToProfile(tx, teacherProfile.id, payment.request);

          // Create subscription for new teacher
          const durationDays = payment.request.planType === "YEARLY" ? 365 : 30;
          const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

          await tx.subscription.create({
            data: {
              teacherId: teacherProfile.id,
              planType: payment.request.planType,
              price: payment.request.amount,
              startDate: now,
              endDate,
              status: SubscriptionStatus.ACTIVE,
              notes: "تم التفعيل بعد التحقق اليدوي من الدفع",
            },
          });

          // Update user role
          await tx.user.update({
            where: { id: payment.request.userId },
            data: { role: UserRole.TEACHER },
          });
        }

        return { subscription: payment.subscription, request: payment.request };
      });

      await createNotification({
        userId: payment.userId,
        type: "PAYMENT_VERIFIED",
        titleAr: "تم التحقق من دفعتك",
        titleFr: "Paiement vérifié",
        titleEn: "Payment Verified",
        bodyAr: `تم التحقق من دفعتك بقيمة $${payment.amount} وتفعيل اشتراكك بنجاح.`,
        bodyFr: `Votre paiement de $${payment.amount} a été vérifié.`,
        bodyEn: `Your payment of $${payment.amount} has been verified.`,
        link: payment.subscription ? "/teacher/subscription" : "/join-teacher",
      });

      return NextResponse.json({ message: "تم التحقق من الدفعة وتفعيل الاشتراك/الطلب تلقائياً" });
    }

    if (action === "REJECT") {
      const ownerNote = String(body.ownerNote || "").trim();

      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id },
          data: { status: PaymentStatus.REJECTED, notes: ownerNote || payment.notes },
        });

        if (payment.subscription) {
          await tx.subscription.update({
            where: { id: payment.subscription.id },
            data: { status: SubscriptionStatus.EXPIRED },
          });
          await tx.teacherProfile.update({
            where: { id: payment.teacherId! },
            data: { isSearchVisible: false },
          });
        }

        if (payment.request) {
          await tx.teacherRequest.update({
            where: { id: payment.request.id },
            data: { status: "REJECTED", ownerNote, reviewedAt: now },
          });
        }
      });

      await createNotification({
        userId: payment.userId,
        type: "PAYMENT_REJECTED",
        titleAr: "تم رفض دفعتك",
        titleFr: "Paiement refusé",
        titleEn: "Payment Rejected",
        bodyAr: ownerNote || "تعذر التحقق من دفعتك. يرجى التحقق من إثبات الدفع والتواصل مع الإدارة.",
        bodyFr: ownerNote || "Votre paiement n'a pas pu être vérifié.",
        bodyEn: ownerNote || "Your payment could not be verified. Please check your payment proof.",
        link: "/teacher/subscription",
      });

      return NextResponse.json({ message: "تم رفض الدفعة" });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH payment error:", err);
    return NextResponse.json({ error: "تعذر تحديث الدفعة" }, { status: 500 });
  }
}