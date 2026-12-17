import type { Prisma } from "@prisma/client";
import { SubscriptionStatus, UserStatus } from "@prisma/client";

/**
 * Profiles visible to students: visible flag, active user, and a live paid
 * subscription or a live free trial (date-based, no cron needed).
 */
export function publicTeacherWhere(now = new Date()): Prisma.TeacherProfileWhereInput {
  return {
    isSearchVisible: true,
    user: { status: UserStatus.ACTIVE },
    OR: [
      { subscriptions: { some: { status: SubscriptionStatus.ACTIVE, endDate: { gt: now } } } },
      { trialEndsAt: { gt: now } },
    ],
  };
}
