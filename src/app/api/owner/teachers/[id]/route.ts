import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { UserRole, UserStatus } from "@prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireOwner();
    const { id } = await context.params;
    const body = await req.json();

    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!teacher) {
      return NextResponse.json({ error: "الأستاذ غير موجود" }, { status: 404 });
    }

    const action = body.action ? String(body.action).toUpperCase() : null;

    if (action === "SUSPEND") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: teacher.userId },
          data: { status: UserStatus.SUSPENDED },
        }),
        prisma.teacherProfile.update({
          where: { id },
          data: { isSearchVisible: false },
        }),
      ]);
      await createNotification({
        userId: teacher.userId,
        type: "ACCOUNT_STATUS_CHANGED",
        titleAr: "تم إيقاف حساب الأستاذ مؤقتاً",
        titleFr: "Compte suspendu",
        titleEn: "Teacher account suspended",
        bodyAr: "تم إيقاف حسابك من طرف إدارة المنصة.",
        bodyFr: "Votre compte a été suspendu par l'administration.",
        bodyEn: "Your account has been suspended by the platform owner.",
      });
      return NextResponse.json({ message: "تم إيقاف حساب الأستاذ" });
    }

    if (action === "REACTIVATE") {
      const now = new Date();
      const hasActiveSub = await prisma.subscription.findFirst({
        where: { teacherId: id, status: "ACTIVE", endDate: { gt: now } },
      });

      await prisma.$transaction([
        prisma.user.update({
          where: { id: teacher.userId },
          data: {
            status: UserStatus.ACTIVE,
            role: teacher.user.role === UserRole.OWNER ? UserRole.OWNER : UserRole.TEACHER,
          },
        }),
        prisma.teacherProfile.update({
          where: { id },
          data: { isSearchVisible: Boolean(hasActiveSub) },
        }),
      ]);
      await createNotification({
        userId: teacher.userId,
        type: "ACCOUNT_STATUS_CHANGED",
        titleAr: "تمت إعادة تفعيل حسابك",
        titleFr: "Compte réactivé",
        titleEn: "Account reactivated",
        bodyAr: "تمت إعادة تفعيل حساب الأستاذ الخاص بك في TutorLink.",
        bodyFr: "Votre compte enseignant a été réactivé.",
        bodyEn: "Your TutorLink teacher account has been reactivated.",
        link: "/teacher",
      });
      return NextResponse.json({ message: "تمت إعادة تفعيل الأستاذ" });
    }

    if (action === "TOGGLE_FEATURED") {
      const updated = await prisma.teacherProfile.update({
        where: { id },
        data: { isFeatured: !teacher.isFeatured },
      });
      return NextResponse.json({ teacher: updated });
    }

    // Standard edit by Owner
    const updated = await prisma.teacherProfile.update({
      where: { id },
      data: {
        fullName: typeof body.fullName === "string" ? body.fullName.trim() : teacher.fullName,
        phone: typeof body.phone === "string" ? body.phone.trim() : teacher.phone,
        bio: typeof body.bio === "string" ? body.bio : teacher.bio,
        wilayaId: body.wilayaId !== undefined ? body.wilayaId || null : teacher.wilayaId,
        communeId: body.communeId !== undefined ? body.communeId || null : teacher.communeId,
        isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : teacher.isFeatured,
        isSearchVisible:
          typeof body.isSearchVisible === "boolean" ? body.isSearchVisible : teacher.isSearchVisible,
      },
    });

    return NextResponse.json({ teacher: updated, message: "تم تحديث بيانات الأستاذ" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحديث الأستاذ" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireOwner();
    const { id } = await context.params;

    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!teacher) {
      return NextResponse.json({ error: "الأستاذ غير موجود" }, { status: 404 });
    }

    if (teacher.user.role === UserRole.OWNER) {
      await prisma.teacherProfile.delete({ where: { id } });
    } else {
      await prisma.user.delete({ where: { id: teacher.userId } });
    }

    return NextResponse.json({ message: "تم حذف حساب الأستاذ بنجاح" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر حذف الأستاذ" }, { status: 500 });
  }
}
