import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { createNotification, notifyOwners } from "@/lib/notifications";
import {
  PaymentStatus,
  PlanType,
  RequestStatus,
  SubscriptionStatus,
  UserRole,
} from "@prisma/client";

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

    // APPROVE / ACTIVATE TEACHER
    const durationDays = requestRecord.planType === PlanType.YEARLY ? 365 : 30;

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
          },
        });
      } else {
        teacherProfile = await tx.teacherProfile.update({
          where: { id: teacherProfile.id },
          data: { isSearchVisible: true },
        });
      }

      const parseIds = (raw: string): string[] => {
        try {
          const parsed = JSON.parse(raw || "[]");
          return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
        } catch {
          return [];
        }
      };
      const subjectIds = parseIds(requestRecord.subjectIds);
      const schoolYearIds = parseIds(requestRecord.schoolYearIds);

      if (subjectIds.length) {
        const existing = await tx.teacherSubject.findMany({
          where: { teacherId: teacherProfile.id },
          select: { subjectId: true },
        });
        const have = new Set(existing.map((e) => e.subjectId));
        const toAdd = subjectIds.filter((id) => !have.has(id));
        if (toAdd.length) {
          await tx.teacherSubject.createMany({
            data: toAdd.map((subjectId) => ({ teacherId: teacherProfile.id, subjectId })),
          });
        }
      }

      if (schoolYearIds.length) {
        const existing = await tx.teacherSchoolYear.findMany({
          where: { teacherId: teacherProfile.id },
          select: { schoolYearId: true },
        });
        const have = new Set(existing.map((e) => e.schoolYearId));
        const toAdd = schoolYearIds.filter((id) => !have.has(id));
        if (toAdd.length) {
          await tx.teacherSchoolYear.createMany({
            data: toAdd.map((schoolYearId) => ({ teacherId: teacherProfile.id, schoolYearId })),
          });
        }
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

      const startDate = currentActive ? currentActive.endDate : now;
      const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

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
      bodyAr: "مبروك! تمت الموافقة على دفعك وتفعيل اشتراكك. يمكنك الآن إعداد ملفك الشخصي ونشر جدول حصصك.",
      bodyFr: "Votre paiement a été vérifié. Vous pouvez maintenant configurer votre profil et emploi du temps.",
      bodyEn: "Your payment is verified and your teacher dashboard is now unlocked.",
      link: "/teacher",
    });

    const isRenewal = requestRecord.requestType === "RENEWAL";
    await notifyOwners({
      type: isRenewal ? "TEACHER_SUBSCRIPTION_RENEWED" : "TEACHER_SUBSCRIPTION_ACTIVATED",
      titleAr: isRenewal ? "تم تجديد اشتراك أستاذ" : "تم تفعيل اشتراك أستاذ",
      titleFr: isRenewal ? "Abonnement enseignant renouvelé" : "Abonnement enseignant activé",
      titleEn: isRenewal ? "Teacher subscription renewed" : "Teacher subscription activated",
      bodyAr: `${isRenewal ? "جدّد" : "فعّل"} الأستاذ ${requestRecord.fullName} اشتراكه حتى ${result.subscription.endDate.toLocaleDateString("ar-DZ")}.`,
      bodyFr: `L'abonnement de ${requestRecord.fullName} est actif jusqu'au ${result.subscription.endDate.toLocaleDateString("fr-DZ")}.`,
      bodyEn: `${requestRecord.fullName}'s subscription is active until ${result.subscription.endDate.toLocaleDateString("en-GB")}.`,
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
