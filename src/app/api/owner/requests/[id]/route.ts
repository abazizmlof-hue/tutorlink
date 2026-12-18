import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { createNotification, notifyOwners } from "@/lib/notifications";
import { applyRequestToProfile } from "@/lib/teacher-request";
import { addDays, PLAN_DURATION_DAYS } from "@/lib/subscriptions";
import { FREE_OFFER_TRIAL_DAYS, getTrialEndDate } from "@/lib/free-offer";
import { isTeacherIpUsed, IP_USED_ERROR } from "@/lib/ip-guard";
import { PaymentStatus, RequestStatus, SubscriptionStatus, UserRole } from "@prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireOwner();
    const { id } = await context.params;
    const body = await req.json();
    const action = String(body.action || "").toUpperCase();
    const ownerNote = String(body.ownerNote || "").trim();

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json({ error: "إجراء غير صالح" }, { status: 400 });
    }

    const requestRecord = await prisma.teacherRequest.findUnique({
      where: { id },
      include: { user: true, payment: true },
    });

    if (!requestRecord) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    if (requestRecord.status !== RequestStatus.PENDING) {
      return NextResponse.json({ error: "تمت معالجة هذا الطلب مسبقاً" }, { status: 400 });
    }

    const now = new Date();

    if (action === "REJECT") {
      await prisma.$transaction(async (tx) => {
        await tx.teacherRequest.update({
          where: { id },
          data: {
            status: RequestStatus.REJECTED,
            ownerNote,
            reviewedAt: now,
          },
        });
        if (requestRecord.payment) {
          await tx.payment.update({
            where: { id: requestRecord.payment.id },
            data: { status: PaymentStatus.REJECTED, notes: ownerNote || requestRecord.payment.notes },
          });
        }
      });

      await createNotification({
        userId: requestRecord.userId,
        type: "TEACHER_REQUEST_REJECTED",
        titleAr: "تم رفض طلب الانضمام / التجديد",
        titleFr: "Demande refusée",
        titleEn: "Request rejected",
        bodyAr: ownerNote || "تعذر قبول طلبك حالياً. يرجى التحقق من إثبات الدفع والتواصل مع الإدارة.",
        bodyFr: ownerNote || "Votre demande n'a pas pu être approuvée.",
        bodyEn: ownerNote || "Your request could not be approved. Please check your payment proof.",
        link: "/join-teacher",
      });

      return NextResponse.json({ message: "تم رفض الطلب" });
    }


    // One teacher account per IP: re-check before approval
    if (
      requestRecord.requestType === "NEW_TEACHER" &&
      requestRecord.ip &&
      (await isTeacherIpUsed(prisma, requestRecord.ip, requestRecord.userId))
    ) {
      return NextResponse.json({ error: IP_USED_ERROR }, { status: 409 });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.teacherRequest.update({
        where: { id },
        data: {
          status: RequestStatus.APPROVED,
          ownerNote,
          reviewedAt: now,
        },
      });

      if (requestRecord.user.role !== UserRole.OWNER) {
        await tx.user.update({
          where: { id: requestRecord.userId },
          data: { role: UserRole.TEACHER, status: "ACTIVE" },
        });
      }

      let teacherProfile = await tx.teacherProfile.findUnique({
        where: { userId: requestRecord.userId },
      });

      // Free trial starts from the teacher's own registration date (25 days).
      // Existing profiles keep the trialEndsAt they already have.
      const trialEndsAt = requestRecord.isFreeTrial
        ? teacherProfile?.trialEndsAt ?? getTrialEndDate(requestRecord.createdAt)
        : null;

      if (!teacherProfile) {
        teacherProfile = await tx.teacherProfile.create({
          data: {
            userId: requestRecord.userId,
            fullName: requestRecord.fullName,
            phone: requestRecord.phone,
            contactEmail: requestRecord.user.email,
            bio: requestRecord.bio,
            wilayaId: requestRecord.wilayaId,
            communeId: requestRecord.communeId,
            isSearchVisible: true,
            trialEndsAt,
            ip: requestRecord.ip ?? null,
          },
        });
      } else {
        const currentProfile = teacherProfile;
        teacherProfile = await tx.teacherProfile.update({
          where: { id: currentProfile.id },
          data: {
            isSearchVisible: true,
            ...(trialEndsAt ? { trialEndsAt } : {}),
            ...(!currentProfile.ip && requestRecord.ip ? { ip: requestRecord.ip } : {}),
          },
        });
      }

      await applyRequestToProfile(tx, teacherProfile.id, requestRecord);

      if (requestRecord.isFreeTrial) {
        return { teacherProfile, subscription: null };
      }

      // If teacher already has an active sub extending into future, start from that endDate
      const currentActive = await tx.subscription.findFirst({
        where: {
          teacherId: teacherProfile.id,
          status: SubscriptionStatus.ACTIVE,
          endDate: { gt: now },
        },
        orderBy: { endDate: "desc" },
      });

      const endDate = addDays(
        currentActive ? currentActive.endDate : now,
        PLAN_DURATION_DAYS[requestRecord.planType]
      );

      const subscription = await tx.subscription.create({
        data: {
          teacherId: teacherProfile.id,
          planType: requestRecord.planType,
          price: requestRecord.amount,
          startDate: now,
          endDate,
          status: SubscriptionStatus.ACTIVE,
          notes: ownerNote || "تم التفعيل بعد التحقق اليدوي من الدفع",
        },
      });

      if (requestRecord.payment) {
        await tx.payment.update({
          where: { id: requestRecord.payment.id },
          data: {
            teacherId: teacherProfile.id,
            subscriptionId: subscription.id,
            status: PaymentStatus.VERIFIED,
            verifiedAt: now,
          },
        });
      }

      return { teacherProfile, subscription };
    });

    await createNotification({
      userId: requestRecord.userId,
      type: "ACCOUNT_ACTIVATED",
      titleAr: "تم تفعيل حساب الأستاذ بنجاح!",
      titleFr: "Votre compte enseignant est activé !",
      titleEn: "Your Teacher Account is Activated!",
      bodyAr: requestRecord.isFreeTrial
        ? `مبروك! تم تفعيل حسابك المجاني لمدة ${FREE_OFFER_TRIAL_DAYS} يوم. يمكنك الآن إعداد ملفك الشخصي ونشر جدول حصصك.`
        : "مبروك! تمت الموافقة على دفعك وتفعيل اشتراكك. يمكنك الآن إعداد ملفك الشخصي ونشر جدول حصصك.",
      bodyFr: requestRecord.isFreeTrial
        ? `Félicitations ! Votre essai gratuit de ${FREE_OFFER_TRIAL_DAYS} jours est activé.`
        : "Votre paiement a été vérifié. Vous pouvez maintenant configurer votre profil et emploi du temps.",
      bodyEn: requestRecord.isFreeTrial
        ? `Congratulations! Your ${FREE_OFFER_TRIAL_DAYS}-day free trial is active.`
        : "Your payment is verified and your teacher dashboard is now unlocked.",
      link: "/teacher",
    });

    const isRenewal = requestRecord.requestType === "RENEWAL";
    await notifyOwners({
      type: isRenewal ? "TEACHER_SUBSCRIPTION_RENEWED" : "TEACHER_SUBSCRIPTION_ACTIVATED",
      titleAr: isRenewal ? "تم تجديد اشتراك أستاذ" : "تم تفعيل اشتراك أستاذ",
      titleFr: isRenewal ? "Abonnement enseignant renouvelé" : "Abonnement enseignant activé",
      titleEn: isRenewal ? "Teacher subscription renewed" : "Teacher subscription activated",
      bodyAr: requestRecord.isFreeTrial
        ? `تم تفعيل التجربة المجانية للأستاذ ${requestRecord.fullName} لمدة ${FREE_OFFER_TRIAL_DAYS} يوم من ${requestRecord.createdAt.toLocaleDateString("ar-DZ")} حتى ${result.teacherProfile.trialEndsAt?.toLocaleDateString("ar-DZ")}.`
        : `${isRenewal ? "جدّد" : "فعّل"} الأستاذ ${requestRecord.fullName} اشتراكه حتى ${result.subscription?.endDate.toLocaleDateString("ar-DZ")}.`,
      bodyFr: requestRecord.isFreeTrial
        ? `Essai gratuit de ${FREE_OFFER_TRIAL_DAYS} jours activé pour ${requestRecord.fullName}.`
        : `L'abonnement de ${requestRecord.fullName} est actif jusqu'au ${result.subscription?.endDate.toLocaleDateString("fr-DZ")}.`,
      bodyEn: requestRecord.isFreeTrial
        ? `${FREE_OFFER_TRIAL_DAYS}-day free trial activated for ${requestRecord.fullName}.`
        : `${requestRecord.fullName}'s subscription is active until ${result.subscription?.endDate.toLocaleDateString("en-GB")}.`,
      link: "/owner/subscriptions",
    });

    return NextResponse.json({
      message: "تم تفعيل حساب الأستاذ والاشتراك بنجاح",
      ...result,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/owner/requests/[id] error:", err);
    return NextResponse.json({ error: "تعذر معالجة الطلب" }, { status: 500 });
  }
}
