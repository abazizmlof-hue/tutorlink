import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { z } from "zod";

const updateSchema = z.object({
  titleAr: z.string().trim().min(2).max(100).optional(),
  titleFr: z.string().trim().min(2).max(100).optional(),
  titleEn: z.string().trim().min(2).max(100).optional(),
  descriptionAr: z.string().trim().max(500).optional(),
  descriptionFr: z.string().trim().max(500).optional(),
  descriptionEn: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const { id } = await context.params;

    const existing = await prisma.suggestedTopic.findFirst({
      where: { id, teacherId },
    });
    if (!existing) {
      return NextResponse.json({ error: "الموضوع غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
    }

    const topic = await prisma.suggestedTopic.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ topic, message: "تم تحديث الموضوع" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحديث الموضوع" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const { id } = await context.params;

    const deleted = await prisma.suggestedTopic.deleteMany({
      where: { id, teacherId },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "الموضوع غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "تم حذف الموضوع" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر حذف الموضوع" }, { status: 500 });
  }
}