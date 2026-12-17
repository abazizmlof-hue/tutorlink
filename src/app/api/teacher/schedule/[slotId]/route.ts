import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { getTeacherSubscriptionSummary } from "@/lib/subscriptions";
import { validateSubjectLevels } from "@/lib/subject-levels-server";
import { DayOfWeek, SlotBookingStatus } from "@prisma/client";

const updateSchema = z.object({
  dayOfWeek: z.nativeEnum(DayOfWeek).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  durationMinutes: z.number().int().min(30).max(300).optional(),
  subjectId: z.string().min(1).optional(),
  schoolYearId: z.string().min(1).optional(),
  bookingStatus: z.nativeEnum(SlotBookingStatus).optional(),
  notes: z.string().max(250).optional(),
  isActive: z.boolean().optional(),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ slotId: string }> }
) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const { slotId } = await context.params;

    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);
    if (!subscriptionSummary.hasActive) {
      return NextResponse.json(
        { error: "انتهى اشتراكك. يرجى التجديد لتعديل جدول الحصص." },
        { status: 403 }
      );
    }

    const existing = await prisma.scheduleSlot.findFirst({
      where: { id: slotId, teacherId },
    });
    if (!existing) {
      return NextResponse.json({ error: "الحصة غير موجودة" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse({
      ...body,
      durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
    }

    if (parsed.data.subjectId || parsed.data.schoolYearId) {
      const levelError = await validateSubjectLevels(
        prisma,
        [parsed.data.subjectId ?? existing.subjectId],
        [parsed.data.schoolYearId ?? existing.schoolYearId]
      );
      if (levelError) {
        return NextResponse.json({ error: levelError }, { status: 400 });
      }
    }

    const slot = await prisma.scheduleSlot.update({
      where: { id: slotId },
      data: parsed.data,
      include: {
        subject: true,
        schoolYear: { include: { educationLevel: true } },
      },
    });

    return NextResponse.json({ slot });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحديث الحصة" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slotId: string }> }
) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const { slotId } = await context.params;

    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);
    if (!subscriptionSummary.hasActive) {
      return NextResponse.json(
        { error: "انتهى اشتراكك. يرجى التجديد لتعديل جدول الحصص." },
        { status: 403 }
      );
    }

    const deleted = await prisma.scheduleSlot.deleteMany({
      where: { id: slotId, teacherId },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "الحصة غير موجودة" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر حذف الحصة" }, { status: 500 });
  }
}
