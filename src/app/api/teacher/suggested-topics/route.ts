import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { z } from "zod";

const topicSchema = z.object({
  titleAr: z.string().trim().min(2).max(100),
  titleFr: z.string().trim().min(2).max(100).optional(),
  titleEn: z.string().trim().min(2).max(100).optional(),
  descriptionAr: z.string().trim().max(500).optional(),
  descriptionFr: z.string().trim().max(500).optional(),
  descriptionEn: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const topics = await prisma.suggestedTopic.findMany({
      where: { teacherId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ topics });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل المواضيع المقترحة" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    const body = await req.json();
    const parsed = topicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الموضوع غير صالحة" }, { status: 400 });
    }

    const maxOrder = await prisma.suggestedTopic.aggregate({
      where: { teacherId },
      _max: { sortOrder: true },
    });

    const topic = await prisma.suggestedTopic.create({
      data: {
        teacherId,
        titleAr: parsed.data.titleAr,
        titleFr: parsed.data.titleFr || parsed.data.titleAr,
        titleEn: parsed.data.titleEn || parsed.data.titleAr,
        descriptionAr: parsed.data.descriptionAr,
        descriptionFr: parsed.data.descriptionFr,
        descriptionEn: parsed.data.descriptionEn,
        createdBy: "teacher",
        createdById: user.id,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return NextResponse.json({ topic, message: "تم إضافة الموضوع المقترح" }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST suggested-topics error:", err);
    return NextResponse.json({ error: "تعذر إضافة الموضوع" }, { status: 500 });
  }
}