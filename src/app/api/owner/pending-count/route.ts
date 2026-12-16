import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { RequestStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireOwner();
    const count = await prisma.teacherRequest.count({
      where: { status: RequestStatus.PENDING },
    });
    return NextResponse.json({ count });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل العدد" }, { status: 500 });
  }
}
