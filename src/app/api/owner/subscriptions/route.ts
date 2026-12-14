import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";

export async function GET() {
  try {
    await requireOwner();
    await syncExpiredSubscriptions();

    const subscriptions = await prisma.subscription.findMany({
      orderBy: [{ status: "asc" }, { endDate: "asc" }],
      include: {
        teacher: {
          select: {
            id: true,
            fullName: true,
            isSearchVisible: true,
            user: { select: { id: true, email: true, status: true } },
          },
        },
      },
    });

    const now = Date.now();
    const enriched = subscriptions.map((s) => {
      const remainingMs = s.endDate.getTime() - now;
      const daysRemaining =
        s.status === "ACTIVE" && remainingMs > 0
          ? Math.ceil(remainingMs / (1000 * 60 * 60 * 24))
          : 0;
      return { ...s, daysRemaining };
    });

    return NextResponse.json({ subscriptions: enriched });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل الاشتراكات" }, { status: 500 });
  }
}
