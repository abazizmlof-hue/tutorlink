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
    const action = String(body.action || "").toUpperCase();

    const user = await prisma.user.findUnique({
      where: { id },
      include: { teacherProfile: true },
    });

    if (!user) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }

    if (user.role === UserRole.OWNER) {
      return NextResponse.json({ error: "لا يمكن تعديل حساب الأونر" }, { status: 403 });
    }

    const now = new Date();

    if (action === "CHANGE_ROLE") {
      const targetRole = body.role === "TEACHER" ? UserRole.TEACHER : UserRole.NORMAL_USER;

      await prisma.user.update({
        where: { id },
        data: { role: targetRole },
      });

      if (targetRole === UserRole.TEACHER && !user.teacherProfile) {
        await prisma.teacherProfile.create({
          data: {
            userId: user.id,
            fullName: user.name,
            contactEmail: user.email,
            isSearchVisible: false,
          },
        });
      }

      await createNotification({
        userId: user.id,
        type: "ROLE_CHANGED",
        titleAr: "تم تغيير دور حسابك",
        titleFr: "Rôle de compte modifié",
        titleEn: "Account Role Changed",
        bodyAr: `تم تغيير دورك إلى ${targetRole === UserRole.TEACHER ? "أستاذ" : "مستخدم عادي"}.`,
        bodyFr: `Votre rôle a été changé à ${targetRole === UserRole.TEACHER ? "Enseignant" : "Utilisateur"}.`,
        bodyEn: `Your role has been changed to ${targetRole === UserRole.TEACHER ? "Teacher" : "Normal User"}.`,
        link: targetRole === UserRole.TEACHER ? "/teacher" : "/",
      });

      return NextResponse.json({ message: "تم تغيير الدور بنجاح" });
    }

    if (action === "SUSPEND_USER") {
      const suspend = body.suspend !== false;
      const newStatus = suspend ? UserStatus.SUSPENDED : UserStatus.ACTIVE;

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id },
          data: { status: newStatus },
        });

        if (user.teacherProfile) {
          await tx.teacherProfile.update({
            where: { id: user.teacherProfile.id },
            data: { isSearchVisible: !suspend },
          });

          if (suspend) {
            await tx.subscription.updateMany({
              where: { teacherId: user.teacherProfile.id, status: "ACTIVE" },
              data: { status: "SUSPENDED" },
            });
          }
        }
      });

      await createNotification({
        userId: user.id,
        type: suspend ? "ACCOUNT_SUSPENDED" : "ACCOUNT_REACTIVATED",
        titleAr: suspend ? "تم إيقاف حسابك" : "تم إعادة تفعيل حسابك",
        titleFr: suspend ? "Compte suspendu" : "Compte réactivé",
        titleEn: suspend ? "Account Suspended" : "Account Reactivated",
        bodyAr: suspend ? "تم إيقاف حسابك مؤقتاً من طرف الإدارة." : "تم إعادة تفعيل حسابك.",
        bodyFr: suspend ? "Votre compte a été temporairement suspendu." : "Votre compte a été réactivé.",
        bodyEn: suspend ? "Your account has been temporarily suspended." : "Your account has been reactivated.",
        link: "/",
      });

      return NextResponse.json({ message: suspend ? "تم إيقاف المستخدم" : "تم إعادة تفعيل المستخدم" });
    }

    if (action === "TOGGLE_VISIBILITY") {
      if (!user.teacherProfile) {
        return NextResponse.json({ error: "ملف أستاذ غير موجود" }, { status: 404 });
      }

      const newVisibility = !user.teacherProfile.isSearchVisible;
      await prisma.teacherProfile.update({
        where: { id: user.teacherProfile.id },
        data: { isSearchVisible: newVisibility },
      });

      return NextResponse.json({ message: newVisibility ? "أصبح الملف مرئياً في البحث" : "تم إخفاء الملف من البحث" });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH user error:", err);
    return NextResponse.json({ error: "تعذر تحديث المستخدم" }, { status: 500 });
  }
}