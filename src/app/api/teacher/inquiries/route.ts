import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const raw = await prisma.inquiry.findMany({
      where: { teacherId },
      orderBy: { createdAt: "desc" },
      include: {
        subject: true,
        schoolYear: true,
      },
    });

    // Respect student/parent privacy consent
    const inquiries = raw.map((inq) => ({
      ...inq,
      senderPhone: inq.shareContactConsent ? inq.senderPhone : "",
    }));

    return NextResponse.json({ inquiries });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل التقديمات" }, { status: 500 });
  }
}
