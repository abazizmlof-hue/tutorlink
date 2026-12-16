import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireAuth();
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "غير مصرح" }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل الإشعارات" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await requireAuth();
    const result = await prisma.notification.deleteMany({
      where: { userId: user.id },
    });
    return NextResponse.json({ success: true, deleted: result.count });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "غير مصرح" }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر مسح الإشعارات" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json().catch(() => ({}));
    const notificationId = typeof body.id === "string" ? body.id : null;

    if (notificationId) {
      await prisma.notification.updateMany({
        where: { id: notificationId, userId: user.id },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "غير مصرح" }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحديث الإشعارات" }, { status: 500 });
  }
}
