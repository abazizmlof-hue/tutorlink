import type { Prisma } from "@prisma/client";

/** Normalize a client IP. Returns null for unknown/local values. */
export function normalizeIp(ip: string | null | undefined) {
  const value = (ip || "").trim();
  if (!value || value === "local" || value === "::1" || value === "127.0.0.1") return null;
  return value.slice(0, 100);
}

/**
 * True when this IP was already used by another user's teacher request
 * (pending or approved) or by another teacher profile.
 */
export async function isTeacherIpUsed(
  db: Prisma.TransactionClient,
  ip: string,
  excludeUserId: string
) {
  const [request, profile] = await Promise.all([
    db.teacherRequest.findFirst({
      where: { ip, userId: { not: excludeUserId }, requestType: "NEW_TEACHER" },
      select: { id: true },
    }),
    db.teacherProfile.findFirst({
      where: { ip, userId: { not: excludeUserId } },
      select: { id: true },
    }),
  ]);
  return Boolean(request || profile);
}

export const IP_USED_ERROR =
  "هذا الـ IP مستعمل من قبل في طلب أو حساب أستاذ آخر. لا يسمح بأكثر من حساب أستاذ واحد من نفس الـ IP.";
