import { prisma } from "./prisma";
import { UserRole } from "@prisma/client";

interface NotificationInput {
  userId: string;
  type: string;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  bodyAr: string;
  bodyFr: string;
  bodyEn: string;
  link?: string;
  dedupeKey?: string;
}

export async function createNotification(input: NotificationInput) {
  if (input.dedupeKey) {
    const existing = await prisma.notification.findUnique({
      where: { dedupeKey: input.dedupeKey },
      select: { id: true },
    });
    if (existing) return existing;
  }

  return prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      titleAr: input.titleAr,
      titleFr: input.titleFr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyFr: input.bodyFr,
      bodyEn: input.bodyEn,
      link: input.link || "",
      dedupeKey: input.dedupeKey,
    },
  });
}

export async function notifyOwners(input: Omit<NotificationInput, "userId" | "dedupeKey"> & { dedupePrefix?: string }) {
  const owners = await prisma.user.findMany({
    where: { role: UserRole.OWNER, status: "ACTIVE" },
    select: { id: true },
  });

  await Promise.all(
    owners.map((owner) =>
      createNotification({
        ...input,
        userId: owner.id,
        dedupeKey: input.dedupePrefix ? `${input.dedupePrefix}:${owner.id}` : undefined,
      })
    )
  );
}
