import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { getDaysRemaining, syncExpiredSubscriptions } from "@/lib/subscriptions";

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

    const now = new Date();
    const enriched = subscriptions.map((s) => ({
      ...s,
      daysRemaining: s.status === "ACTIVE" ? getDaysRemaining(s.endDate, now) : 0,
    }));

    return NextResponse.json({ subscriptions: enriched });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل الاشتراكات" }, { status: 500 });
  }
}
