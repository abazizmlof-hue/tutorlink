import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireTeacher();
    const count = await prisma.inquiry.count({
      where: { teacherId: user.teacherProfile!.id, status: "NEW" },
    });
    return NextResponse.json({ count });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل العدد" }, { status: 500 });
  }
}
