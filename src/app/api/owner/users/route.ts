import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    await requireOwner();

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        teacherProfile: {
          select: { id: true, fullName: true, isSearchVisible: true, profileViews: true, averageRating: true, totalReviews: true }
        },
        _count: { select: { payments: true, reviews: true, teacherRequests: true } },
      },
    });

    return NextResponse.json({ users });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل المستخدمين" }, { status: 500 });
  }
}