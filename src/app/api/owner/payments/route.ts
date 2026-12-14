import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { PaymentStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireOwner();

    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        teacher: { select: { id: true, fullName: true } },
        subscription: { select: { id: true, planType: true, status: true } },
        request: { select: { id: true, planType: true, status: true } },
      },
    });

    return NextResponse.json({ payments });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل المدفوعات" }, { status: 500 });
  }
}