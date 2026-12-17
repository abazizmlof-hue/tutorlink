import { prisma } from "./prisma";
import { notifyOwners } from "./notifications";
import { SecurityBlockType } from "@prisma/client";

const LOCK_WINDOW_MS = 15 * 60 * 1000;
const EMAIL_FAIL_LIMIT = 5;
const IP_FAIL_LIMIT = 20;
const ALERT_WINDOW_MS = 10 * 60 * 1000;
const ALERT_THRESHOLD = 5;
// Only real credential failures count toward automatic locks.
const COUNTED_REASONS = ["WRONG_PASSWORD", "UNKNOWN_EMAIL", "NO_PASSWORD"];

export async function logLoginAttempt(data: {
  email?: string;
  ip?: string;
  success?: boolean;
  reason: string;
}) {
  try {
    await prisma.loginAttempt.create({
      data: {
        email: (data.email || "").toLowerCase().slice(0, 200),
        ip: (data.ip || "local").slice(0, 100),
        success: Boolean(data.success),
        reason: data.reason,
      },
    });
  } catch (err) {
    console.error("logLoginAttempt error:", err);
  }
}

export async function getActiveBlock(ip: string, email: string) {
  const where: { type: SecurityBlockType; value: string }[] = [
    { type: SecurityBlockType.IP, value: ip },
  ];
  if (email) where.push({ type: SecurityBlockType.EMAIL, value: email });
  return prisma.securityBlock.findFirst({
    where: { OR: where },
    orderBy: { createdAt: "desc" },
  });
}

export async function getLoginLock(ip: string, email: string) {
  const since = new Date(Date.now() - LOCK_WINDOW_MS);
  const base = { success: false, reason: { in: COUNTED_REASONS }, createdAt: { gte: since } };

  const [ipFails, emailFails] = await Promise.all([
    prisma.loginAttempt.count({ where: { ...base, ip } }),
    email ? prisma.loginAttempt.count({ where: { ...base, email } }) : Promise.resolve(0),
  ]);

  if (ipFails < IP_FAIL_LIMIT && emailFails < EMAIL_FAIL_LIMIT) {
    return { locked: false, retryAfterSec: 0 };
  }

  const oldest = await prisma.loginAttempt.findFirst({
    where: { ...base, OR: [{ ip }, ...(email ? [{ email }] : [])] },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  const retryAfterSec = oldest
    ? Math.max(1, Math.ceil((oldest.createdAt.getTime() + LOCK_WINDOW_MS - Date.now()) / 1000))
    : 60;

  return { locked: true, retryAfterSec };
}

async function alertOwners(kind: "IP" | "EMAIL", value: string, count: number) {
  const bucket = Math.floor(Date.now() / (30 * 60 * 1000));
  await notifyOwners({
    type: "SECURITY_ALERT",
    titleAr: "تنبيه أمني: محاولات دخول مشبوهة",
    titleFr: "Alerte sécurité : tentatives de connexion suspectes",
    titleEn: "Security alert: suspicious sign-in attempts",
    bodyAr: `تم رصد ${count} محاولات دخول فاشلة خلال 10 دقائق ${kind === "IP" ? "من العنوان" : "على الحساب"} ${value}.`,
    bodyFr: `${count} échecs de connexion en 10 minutes ${kind === "IP" ? "depuis l'IP" : "pour le compte"} ${value}.`,
    bodyEn: `${count} failed sign-ins in 10 minutes ${kind === "IP" ? "from IP" : "for account"} ${value}.`,
    link: "/owner/security",
    dedupePrefix: `security-alert:${kind}:${value}:${bucket}`,
  });
}

export async function recordFailedLogin(ip: string, email: string, reason: string) {
  await logLoginAttempt({ ip, email, reason });
  try {
    const since = new Date(Date.now() - ALERT_WINDOW_MS);
    const base = { success: false, reason: { in: COUNTED_REASONS }, createdAt: { gte: since } };
    const [ipCount, emailCount] = await Promise.all([
      prisma.loginAttempt.count({ where: { ...base, ip } }),
      email ? prisma.loginAttempt.count({ where: { ...base, email } }) : Promise.resolve(0),
    ]);
    if (ipCount >= ALERT_THRESHOLD) await alertOwners("IP", ip, ipCount);
    if (email && emailCount >= ALERT_THRESHOLD) await alertOwners("EMAIL", email, emailCount);
  } catch (err) {
    console.error("recordFailedLogin alert error:", err);
  }
}
