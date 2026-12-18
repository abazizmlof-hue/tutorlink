import { prisma } from "./prisma";
import { PlanType, SubscriptionStatus } from "@prisma/client";
import { createNotification, notifyOwners } from "./notifications";
import { getTrialStartDate } from "./free-offer";

export const PLAN_DURATION_DAYS: Record<PlanType, number> = {
  MONTHLY: 30,
  YEARLY: 365,
};

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** End date for a subscription plan starting at the given date. */
export function getPlanEndDate(startDate: Date, planType: PlanType) {
  return addDays(startDate, PLAN_DURATION_DAYS[planType]);
}

export function getDaysRemaining(endDate: Date, now = new Date()) {
  const remainingMs = endDate.getTime() - now.getTime();
  return remainingMs > 0 ? Math.ceil(remainingMs / (24 * 60 * 60 * 1000)) : 0;
}

/**
 * Automatically expires overdue subscriptions based on endDate <= now(),
 * hides affected teachers from public search, and issues deduplicated notifications
 * for both expired and soon-to-expire (<= 5 days) subscriptions.
 */
export async function syncExpiredSubscriptions() {
  const now = new Date();
  const fiveDaysLater = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

  // 1. Find ACTIVE subscriptions whose endDate has passed
  const expiredSubs = await prisma.subscription.findMany({
    where: {
      status: SubscriptionStatus.ACTIVE,
      endDate: { lte: now },
    },
    include: {
      teacher: {
        select: {
          id: true,
          userId: true,
          fullName: true,
        },
      },
    },
  });

  for (const sub of expiredSubs) {
    await prisma.$transaction(async (tx) => {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: SubscriptionStatus.EXPIRED },
      });

      // Check if teacher has another active subscription or a live free trial before hiding
      const otherActive = await tx.subscription.findFirst({
        where: {
          teacherId: sub.teacherId,
          status: SubscriptionStatus.ACTIVE,
          endDate: { gt: now },
        },
      });
      const profile = await tx.teacherProfile.findUnique({
        where: { id: sub.teacherId },
        select: { trialEndsAt: true },
      });
      const trialActive = Boolean(profile?.trialEndsAt && profile.trialEndsAt > now);

      if (!otherActive && !trialActive) {
        await tx.teacherProfile.update({
          where: { id: sub.teacherId },
          data: { isSearchVisible: false },
        });
      }
    });

    await createNotification({
      userId: sub.teacher.userId,
      type: "SUBSCRIPTION_EXPIRED",
      titleAr: "انتهى اشتراكك في TutorLink",
      titleFr: "Votre abonnement a expiré",
      titleEn: "Your TutorLink subscription has expired",
      bodyAr: "انتهت مدة اشتراكك وتم إخفاء ملفك مؤقتاً من البحث العام. يرجى طلب التجديد لإعادة تفعيل ملفك.",
      bodyFr: "Votre abonnement a expiré et votre profil est temporairement masqué des résultats.",
      bodyEn: "Your subscription expired and your profile is hidden from search until renewed.",
      link: "/teacher/subscription",
      dedupeKey: `sub-expired:${sub.id}`,
    });

    await notifyOwners({
      type: "TEACHER_SUBSCRIPTION_EXPIRED",
      titleAr: "انتهاء اشتراك أستاذ",
      titleFr: "Abonnement enseignant expiré",
      titleEn: "Teacher subscription expired",
      bodyAr: `انتهى اشتراك الأستاذ ${sub.teacher.fullName} وتم إخفاء ملفه من نتائج البحث تلقائياً.`,
      bodyFr: `L'abonnement de ${sub.teacher.fullName} a expiré.`,
      bodyEn: `${sub.teacher.fullName}'s subscription expired and was hidden from search.`,
      link: "/owner/subscriptions",
      dedupePrefix: `owner-sub-expired:${sub.id}`,
    });
  }

  // 2. Find subscriptions expiring within 5 days
  const expiringSoon = await prisma.subscription.findMany({
    where: {
      status: SubscriptionStatus.ACTIVE,
      endDate: { gt: now, lte: fiveDaysLater },
    },
    include: {
      teacher: {
        select: {
          id: true,
          userId: true,
          fullName: true,
        },
      },
    },
  });

  for (const sub of expiringSoon) {
    const daysLeft = Math.max(1, Math.ceil((sub.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    await createNotification({
      userId: sub.teacher.userId,
      type: "SUBSCRIPTION_EXPIRING_SOON",
      titleAr: "اشتراكك على وشك الانتهاء",
      titleFr: "Votre abonnement expire bientôt",
      titleEn: "Your subscription is expiring soon",
      bodyAr: `تبقى ${daysLeft} أيام على انتهاء اشتراكك. بادر بطلب التجديد لضمان استمرار ظهور ملفك للتلاميذ.`,
      bodyFr: `Il reste ${daysLeft} jours avant l'expiration de votre abonnement.`,
      bodyEn: `${daysLeft} days left on your subscription. Request renewal to stay visible.`,
      link: "/teacher/subscription",
      dedupeKey: `sub-soon:${sub.id}`,
    });

    await notifyOwners({
      type: "TEACHER_SUBSCRIPTION_EXPIRING_SOON",
      titleAr: "اشتراك أستاذ يقترب من الانتهاء",
      titleFr: "Abonnement proche de l'expiration",
      titleEn: "Teacher subscription expiring soon",
      bodyAr: `اشتراك الأستاذ ${sub.teacher.fullName} سينتهي خلال ${daysLeft} أيام.`,
      bodyFr: `L'abonnement de ${sub.teacher.fullName} expire dans ${daysLeft} jours.`,
      bodyEn: `${sub.teacher.fullName}'s subscription expires in ${daysLeft} days.`,
      link: "/owner/subscriptions",
      dedupePrefix: `owner-sub-soon:${sub.id}`,
    });
  }
}

export async function getTeacherSubscriptionSummary(teacherId: string) {
  await syncExpiredSubscriptions();
  const now = new Date();

  const [latestSub, profile] = await Promise.all([
    prisma.subscription.findFirst({
      where: { teacherId },
      orderBy: { endDate: "desc" },
    }),
    prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { trialEndsAt: true },
    }),
  ]);

  const trialEndsAt = profile?.trialEndsAt ?? null;
  const trialActive = Boolean(trialEndsAt && trialEndsAt.getTime() > now.getTime());
  const trial = trialEndsAt
    ? {
        startDate: getTrialStartDate(trialEndsAt),
        endDate: trialEndsAt,
        daysRemaining: trialActive ? getDaysRemaining(trialEndsAt, now) : 0,
        active: trialActive,
      }
    : null;

  const isSubActive = Boolean(
    latestSub &&
      latestSub.status === SubscriptionStatus.ACTIVE &&
      latestSub.endDate.getTime() > now.getTime()
  );

  if (isSubActive && latestSub) {
    return {
      hasActive: true,
      status: latestSub.status,
      daysRemaining: getDaysRemaining(latestSub.endDate, now),
      subscription: latestSub,
      trial,
    };
  }

  if (trialActive && trial) {
    return {
      hasActive: true,
      status: "TRIAL" as const,
      daysRemaining: trial.daysRemaining,
      subscription: null,
      trial,
    };
  }

  if (!latestSub) {
    return {
      hasActive: false,
      status: "NONE" as const,
      daysRemaining: 0,
      subscription: null,
      trial,
    };
  }

  return {
    hasActive: false,
    status: latestSub.status,
    daysRemaining: 0,
    subscription: latestSub,
    trial,
  };
}
