import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { createNotification, notifyOwners } from "@/lib/notifications";
import { PlanType, SubscriptionStatus } from "@prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireOwner();
    const { id } = await context.params;
    const body = await req.json();
    const action = String(body.action || "").toUpperCase();

    const sub = await prisma.subscription.findUnique({
      where: { id },
      include: { teacher: { include: { user: true } } },
    });

    if (!sub) {
      return NextResponse.json({ error: "الاشتراك غير موجود" }, { status: 404 });
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    const monthlyPrice = settings?.monthlyPrice ?? 14.99;
    const yearlyPrice = settings?.yearlyPrice ?? 169.88;
    const now = new Date();

    if (action === "SUSPEND") {
      await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: { status: SubscriptionStatus.SUSPENDED },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: false },
        }),
      ]);
      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_SUSPENDED",
        titleAr: "تم إيقاف اشتراكك",
        titleFr: "Abonnement suspendu",
        titleEn: "Subscription suspended",
        bodyAr: "تم إيقاف اشتراكك مؤقتاً من طرف الإدارة.",
        bodyFr: "Votre abonnement a été suspendu.",
        bodyEn: "Your subscription has been suspended.",
        link: "/teacher/subscription",
      });
      return NextResponse.json({ message: "تم إيقاف الاشتراك" });
    }

    if (action === "ACTIVATE") {
      const endDate =
        sub.endDate > now
          ? sub.endDate
          : new Date(
              now.getTime() + (sub.planType === PlanType.YEARLY ? 365 : 30) * 24 * 60 * 60 * 1000
            );
      await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: { status: SubscriptionStatus.ACTIVE, endDate },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: true },
        }),
      ]);
      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_ACTIVATED",
        titleAr: "تم تفعيل اشتراكك",
        titleFr: "Abonnement activé",
        titleEn: "Subscription activated",
        bodyAr: "اشتراكك نشط الآن وملفك ظاهر في نتائج البحث.",
        bodyFr: "Votre abonnement est maintenant actif.",
        bodyEn: "Your subscription is now active and visible in search.",
        link: "/teacher/subscription",
      });
      return NextResponse.json({ message: "تم تفعيل الاشتراك" });
    }

    if (action === "RENEW") {
      const newPlan =
        body.planType === "YEARLY"
          ? PlanType.YEARLY
          : body.planType === "MONTHLY"
            ? PlanType.MONTHLY
            : sub.planType;
      const days = newPlan === PlanType.YEARLY ? 365 : 30;
      const price = newPlan === PlanType.YEARLY ? yearlyPrice : monthlyPrice;
      const baseDate = sub.endDate > now ? sub.endDate : now;
      const newEndDate = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.subscription.create({
          data: {
            teacherId: sub.teacherId,
            planType: newPlan,
            price,
            startDate: now,
            endDate: newEndDate,
            status: SubscriptionStatus.ACTIVE,
            notes: "تجديد الاشتراك من لوحة الأونر",
          },
        }),
        prisma.subscription.update({
          where: { id },
          data: { status: SubscriptionStatus.EXPIRED },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: true },
        }),
      ]);

      await notifyOwners({
        type: "TEACHER_SUBSCRIPTION_RENEWED",
        titleAr: "تم تجديد اشتراك أستاذ",
        titleFr: "Abonnement enseignant renouvelé",
        titleEn: "Teacher subscription renewed",
        bodyAr: `جدّد الأستاذ ${sub.teacher.fullName} اشتراكه (${newPlan === PlanType.YEARLY ? "سنوي" : "شهري"}) حتى ${newEndDate.toLocaleDateString("ar-DZ")}.`,
        bodyFr: `${sub.teacher.fullName} a renouvelé son abonnement jusqu'au ${newEndDate.toLocaleDateString("fr-DZ")}.`,
        bodyEn: `${sub.teacher.fullName} renewed the subscription until ${newEndDate.toLocaleDateString("en-GB")}.`,
        link: "/owner/subscriptions",
      });

      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_RENEWED",
        titleAr: "تم تجديد اشتراكك بنجاح",
        titleFr: "Abonnement renouvelé",
        titleEn: "Subscription renewed",
        bodyAr: `تم تجديد اشتراكك (${newPlan === PlanType.YEARLY ? "سنوي" : "شهري"}) وملفك ظاهر الآن للتلاميذ.`,
        bodyFr: "Votre abonnement a été renouvelé avec succès.",
        bodyEn: "Your subscription has been renewed successfully.",
        link: "/teacher/subscription",
      });
      return NextResponse.json({ message: "تم تجديد الاشتراك بنجاح" });
    }

    if (action === "EXTEND") {
      const extraDays = Math.max(1, Math.min(730, Number(body.days) || 30));
      const baseDate = sub.endDate > now ? sub.endDate : now;
      const newEndDate = new Date(baseDate.getTime() + extraDays * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: { endDate: newEndDate, status: SubscriptionStatus.ACTIVE },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: true },
        }),
      ]);

      await notifyOwners({
        type: "TEACHER_SUBSCRIPTION_EXTENDED",
        titleAr: "تم تمديد اشتراك أستاذ",
        titleFr: "Abonnement enseignant prolongé",
        titleEn: "Teacher subscription extended",
        bodyAr: `تم تمديد اشتراك الأستاذ ${sub.teacher.fullName} بـ ${extraDays} يوماً حتى ${newEndDate.toLocaleDateString("ar-DZ")}.`,
        bodyFr: `L'abonnement de ${sub.teacher.fullName} a été prolongé de ${extraDays} jours.`,
        bodyEn: `${sub.teacher.fullName}'s subscription was extended by ${extraDays} days.`,
        link: "/owner/subscriptions",
      });

      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_EXTENDED",
        titleAr: `تم تمديد اشتراكك بـ ${extraDays} يوماً`,
        titleFr: `Abonnement prolongé de ${extraDays} jours`,
        titleEn: `Subscription extended by ${extraDays} days`,
        bodyAr: `تمت إضافة ${extraDays} يوماً إلى صلاحية اشتراكك في TutorLink.`,
        bodyFr: `${extraDays} jours ont été ajoutés à votre abonnement.`,
        bodyEn: `${extraDays} days have been added to your subscription.`,
        link: "/teacher/subscription",
      });
      return NextResponse.json({ message: `تم تمديد الاشتراك بـ ${extraDays} يوماً` });
    }

    if (action === "SET_DAYS") {
      const days = Math.round(Number(body.days));
      if (!Number.isFinite(days) || days < 1 || days > 730) {
        return NextResponse.json({ error: "عدد الأيام يجب أن يكون بين 1 و 730" }, { status: 400 });
      }
      const newEndDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: { endDate: newEndDate, status: SubscriptionStatus.ACTIVE },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: true },
        }),
        prisma.user.update({
          where: { id: sub.teacher.userId },
          data: { status: "ACTIVE" },
        }),
      ]);

      await notifyOwners({
        type: "TEACHER_SUBSCRIPTION_DAYS_SET",
        titleAr: "تحديد الأيام المتبقية لاشتراك أستاذ",
        titleFr: "Jours restants mis à jour",
        titleEn: "Teacher remaining days updated",
        bodyAr: `تم تعيين الأيام المتبقية لاشتراك الأستاذ ${sub.teacher.fullName}: ${days} يوماً (ينتهي في ${newEndDate.toLocaleDateString("ar-DZ")}).`,
        bodyFr: `Jours restants pour ${sub.teacher.fullName} : ${days} jours.`,
        bodyEn: `Remaining days for ${sub.teacher.fullName}: ${days} days.`,
        link: "/owner/subscriptions",
      });

      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_UPDATED",
        titleAr: "تم تحديث اشتراكك",
        titleFr: "Abonnement mis à jour",
        titleEn: "Subscription updated",
        bodyAr: `تم تحديد مدة اشتراكك: ${days} يوماً متبقية (ينتهي في ${newEndDate.toLocaleDateString("ar-DZ")}).`,
        bodyFr: `Votre abonnement est valable ${days} jours (expire le ${newEndDate.toLocaleDateString("fr-DZ")}).`,
        bodyEn: `Your subscription is valid for ${days} more days (ends ${newEndDate.toLocaleDateString("en-GB")}).`,
        link: "/teacher/subscription",
      });

      return NextResponse.json({ message: `تم تعيين الأيام المتبقية: ${days} يوماً` });
    }

    if (action === "REDUCE_DAYS") {
      const reduceDays = Math.max(1, Math.min(730, Number(body.days) || 30));
      const baseDate = sub.endDate > now ? sub.endDate : now;
      const newEndDate = new Date(baseDate.getTime() - reduceDays * 24 * 60 * 60 * 1000);
      
      // Don't allow reducing past the start date or making it expired immediately
      if (newEndDate <= sub.startDate) {
        return NextResponse.json({ error: "لا يمكن تقليل الأيام إلى ما قبل تاريخ البداية" }, { status: 400 });
      }

      const newStatus = newEndDate <= now ? SubscriptionStatus.EXPIRED : SubscriptionStatus.ACTIVE;

      await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: { endDate: newEndDate, status: newStatus },
        }),
        prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: newStatus === SubscriptionStatus.ACTIVE },
        }),
      ]);

      await createNotification({
        userId: sub.teacher.userId,
        type: "SUBSCRIPTION_REDUCED",
        titleAr: `تم تقليل اشتراكك بـ ${reduceDays} يوماً`,
        titleFr: `Abonnement réduit de ${reduceDays} jours`,
        titleEn: `Subscription reduced by ${reduceDays} days`,
        bodyAr: `تم خصم ${reduceDays} يوماً من صلاحية اشتراكك في TutorLink.`,
        bodyFr: `${reduceDays} jours ont été déduits de votre abonnement.`,
        bodyEn: `${reduceDays} days have been deducted from your subscription.`,
        link: "/teacher/subscription",
      });
      return NextResponse.json({ message: `تم تقليل الاشتراك بـ ${reduceDays} يوماً` });
    }

    if (action === "CHANGE_PLAN") {
      const targetPlan = body.planType === "YEARLY" ? PlanType.YEARLY : PlanType.MONTHLY;
      const newPrice = targetPlan === PlanType.YEARLY ? yearlyPrice : monthlyPrice;
      const durationDays = targetPlan === PlanType.YEARLY ? 365 : 30;
      const now = new Date();
      
      const sub = await prisma.subscription.findUnique({ where: { id } });
      const baseDate = sub && sub.endDate > now ? sub.endDate : now;
      const newEndDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
      
      await prisma.subscription.update({
        where: { id },
        data: { planType: targetPlan, price: newPrice, endDate: newEndDate, status: SubscriptionStatus.ACTIVE },
      });
      
      if (sub) {
        await prisma.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: true },
        });
      }
      
      return NextResponse.json({ message: "تم تغيير نوع الاشتراك وتحديث تاريخ الانتهاء" });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH subscription error:", err);
    return NextResponse.json({ error: "تعذر تحديث الاشتراك" }, { status: 500 });
  }
}
