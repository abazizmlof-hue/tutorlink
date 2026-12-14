import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { InquiryStatus } from "@prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ inquiryId: string }> }
) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const { inquiryId } = await context.params;

    const existing = await prisma.inquiry.findFirst({
      where: { id: inquiryId, teacherId },
    });
    if (!existing) {
      return NextResponse.json({ error: "التقديم غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const status = Object.values(InquiryStatus).includes(body.status)
      ? (body.status as InquiryStatus)
      : existing.status;
    const teacherReply =
      typeof body.teacherReply === "string" ? body.teacherReply.trim() : existing.teacherReply;

    const updated = await prisma.inquiry.update({
      where: { id: inquiryId },
      data: {
        status,
        teacherReply,
        repliedAt: teacherReply && !existing.repliedAt ? new Date() : existing.repliedAt,
      },
    });

    return NextResponse.json({ inquiry: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحديث التقديم" }, { status: 500 });
  }
}
