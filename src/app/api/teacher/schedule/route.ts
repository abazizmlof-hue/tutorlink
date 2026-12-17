import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { getTeacherSubscriptionSummary } from "@/lib/subscriptions";
import { validateSubjectLevels } from "@/lib/subject-levels-server";
import { DayOfWeek, SlotBookingStatus } from "@prisma/client";

const slotSchema = z.object({
  dayOfWeek: z.nativeEnum(DayOfWeek),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "صيغة الوقت يجب أن تكون HH:MM"),
  durationMinutes: z.number().int().min(30).max(300).default(90),
  subjectId: z.string().min(1),
  schoolYearId: z.string().min(1),
  bookingStatus: z.nativeEnum(SlotBookingStatus).default(SlotBookingStatus.OPEN),
  notes: z.string().max(250).optional().default(""),
});

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);

    const schedules = await prisma.scheduleSlot.findMany({
      where: { teacherId },
      include: {
        subject: true,
        schoolYear: { include: { educationLevel: true } },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });

    return NextResponse.json({ schedules, subscriptionSummary });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "فشل تحميل جدول الحصص" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);
    if (!subscriptionSummary.hasActive) {
      return NextResponse.json(
        { error: "انتهى اشتراكك. يرجى التجديد لإضافة حصص للجدول." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = slotSchema.safeParse({
      ...body,
      durationMinutes: Number(body.durationMinutes || 90),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الحصة غير صالحة" },
        { status: 400 }
      );
    }

    const levelError = await validateSubjectLevels(
      prisma,
      [parsed.data.subjectId],
      [parsed.data.schoolYearId]
    );
    if (levelError) {
      return NextResponse.json({ error: levelError }, { status: 400 });
    }

    const slot = await prisma.scheduleSlot.create({
      data: {
        teacherId,
        ...parsed.data,
      },
      include: {
        subject: true,
        schoolYear: { include: { educationLevel: true } },
      },
    });

    return NextResponse.json({ slot }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST schedule error:", err);
    return NextResponse.json({ error: "فشل إضافة الحصة" }, { status: 500 });
  }
}
