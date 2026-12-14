import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";
import { PlanType, SubscriptionStatus, UserRole } from "@prisma/client";

export async function GET(req: Request) {
  try {
    await requireOwner();
    await syncExpiredSubscriptions();

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();

    const teachers = await prisma.teacherProfile.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q } },
              { user: { email: { contains: q } } },
              { phone: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, status: true, createdAt: true } },
        wilaya: true,
        commune: true,
        subjects: { include: { subject: true } },
        subscriptions: { orderBy: { endDate: "desc" }, take: 1 },
        _count: { select: { inquiries: true, reviews: true, schedules: true } },
      },
    });

    return NextResponse.json({ teachers });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل قائمة الأساتذة" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireOwner();
    const body = await req.json();

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "Tutor@2026!");
    const phone = String(body.phone || "").trim();
    const bio = String(body.bio || "").trim();
    const wilayaId = body.wilayaId ? String(body.wilayaId) : null;
    const communeId = body.communeId ? String(body.communeId) : null;
    const planType = body.planType === "YEARLY" ? PlanType.YEARLY : PlanType.MONTHLY;
    const activateNow = body.activateNow !== false;

    if (fullName.length < 2 || !email.includes("@")) {
      return NextResponse.json({ error: "الاسم والبريد الإلكتروني مطلوبان" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      include: { teacherProfile: true },
    });

    if (existing?.teacherProfile) {
      return NextResponse.json({ error: "يوجد ملف أستاذ لهذا البريد الإلكتروني بالفعل" }, { status: 409 });
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    const price =
      planType === PlanType.YEARLY
        ? (settings?.yearlyPrice ?? 169.88)
        : (settings?.monthlyPrice ?? 14.99);
    const now = new Date();
    const endDate = new Date(
      now.getTime() + (planType === PlanType.YEARLY ? 365 : 30) * 24 * 60 * 60 * 1000
    );

    const created = await prisma.$transaction(async (tx) => {
      let user = existing;
      if (!user) {
        const passwordHash = await bcrypt.hash(password, 10);
        user = await tx.user.create({
          data: {
            name: fullName,
            email,
            passwordHash,
            role: UserRole.TEACHER,
          },
          include: { teacherProfile: true },
        });
      } else if (user.role !== UserRole.OWNER) {
        await tx.user.update({
          where: { id: user.id },
          data: { role: UserRole.TEACHER, status: "ACTIVE" },
        });
      }

      const profile = await tx.teacherProfile.create({
        data: {
          userId: user.id,
          fullName,
          phone,
          contactEmail: email,
          bio,
          wilayaId,
          communeId,
          isSearchVisible: activateNow,
        },
      });

      if (activateNow) {
        await tx.subscription.create({
          data: {
            teacherId: profile.id,
            planType,
            price,
            startDate: now,
            endDate,
            status: SubscriptionStatus.ACTIVE,
            notes: "إضافة يدوية من طرف الأونر",
          },
        });
      }

      return profile;
    });

    return NextResponse.json({ teacher: created, message: "تمت إضافة الأستاذ بنجاح" }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/owner/teachers error:", err);
    return NextResponse.json({ error: "تعذر إضافة الأستاذ" }, { status: 500 });
  }
}
