import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    await requireOwner();
    const [settings, subjects, levels, wilayas] = await Promise.all([
      prisma.platformSetting.findUnique({ where: { id: "default" } }),
      prisma.subject.findMany({ orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }] }),
      prisma.educationLevel.findMany({
        orderBy: { sortOrder: "asc" },
        include: { schoolYears: { orderBy: { sortOrder: "asc" } } },
      }),
      prisma.wilaya.findMany({
        orderBy: { code: "asc" },
        include: { communes: { orderBy: { nameAr: "asc" } } },
      }),
    ]);

    return NextResponse.json({ settings, subjects, levels, wilayas });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل الإعدادات" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await requireOwner();
    const body = await req.json();

    const updated = await prisma.platformSetting.upsert({
      where: { id: "default" },
      update: {
        siteName: typeof body.siteName === "string" ? body.siteName : undefined,
        siteTaglineAr: typeof body.siteTaglineAr === "string" ? body.siteTaglineAr : undefined,
        siteTaglineFr: typeof body.siteTaglineFr === "string" ? body.siteTaglineFr : undefined,
        siteTaglineEn: typeof body.siteTaglineEn === "string" ? body.siteTaglineEn : undefined,
        monthlyPrice: body.monthlyPrice ? Number(body.monthlyPrice) : undefined,
        yearlyPrice: body.yearlyPrice ? Number(body.yearlyPrice) : undefined,
        paymentInstructionsAr:
          typeof body.paymentInstructionsAr === "string" ? body.paymentInstructionsAr : undefined,
        ownerContactPhone:
          typeof body.ownerContactPhone === "string" ? body.ownerContactPhone : undefined,
        ownerContactWhatsApp:
          typeof body.ownerContactWhatsApp === "string" ? body.ownerContactWhatsApp : undefined,
        ownerContactEmail:
          typeof body.ownerContactEmail === "string" ? body.ownerContactEmail : undefined,
        ccpAccount: typeof body.ccpAccount === "string" ? body.ccpAccount : undefined,
        baridiMobRip: typeof body.baridiMobRip === "string" ? body.baridiMobRip : undefined,
        notifyOnNewUser:
          typeof body.notifyOnNewUser === "boolean" ? body.notifyOnNewUser : undefined,
        notifyOnNewRequest:
          typeof body.notifyOnNewRequest === "boolean" ? body.notifyOnNewRequest : undefined,
        notifyOnExpirySoon:
          typeof body.notifyOnExpirySoon === "boolean" ? body.notifyOnExpirySoon : undefined,
      },
      create: { id: "default" },
    });

    return NextResponse.json({ settings: updated, message: "تم حفظ الإعدادات بنجاح" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر حفظ الإعدادات" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireOwner();
    const body = await req.json();

    if (body.kind === "ADD_SUBJECT") {
      const nameAr = String(body.nameAr || "").trim();
      const nameFr = String(body.nameFr || nameAr).trim();
      const nameEn = String(body.nameEn || nameAr).trim();
      if (!nameAr) return NextResponse.json({ error: "اسم المادة مطلوب" }, { status: 400 });

      const slug =
        nameEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `subject-${Date.now()}`;

      const subject = await prisma.subject.create({
        data: { slug: `${slug}-${Date.now().toString().slice(-4)}`, nameAr, nameFr, nameEn },
      });
      return NextResponse.json({ subject, message: "تمت إضافة المادة الدراسية" }, { status: 201 });
    }

    if (body.kind === "TOGGLE_SUBJECT" && body.id) {
      const existing = await prisma.subject.findUnique({ where: { id: String(body.id) } });
      if (!existing) return NextResponse.json({ error: "المادة غير موجودة" }, { status: 404 });
      const subject = await prisma.subject.update({
        where: { id: existing.id },
        data: { isActive: !existing.isActive },
      });
      return NextResponse.json({ subject });
    }

    if (body.kind === "ADD_SCHOOL_YEAR") {
      const educationLevelId = String(body.educationLevelId || "");
      const nameAr = String(body.nameAr || "").trim();
      const nameFr = String(body.nameFr || nameAr).trim();
      const nameEn = String(body.nameEn || nameAr).trim();
      if (!educationLevelId || !nameAr) {
        return NextResponse.json({ error: "المستوى والاسم مطلوبان" }, { status: 400 });
      }
      const slug = `yr-${Date.now()}`;
      const schoolYear = await prisma.schoolYear.create({
        data: { educationLevelId, slug, nameAr, nameFr, nameEn },
      });
      return NextResponse.json({ schoolYear, message: "تمت إضافة السنة الدراسية" }, { status: 201 });
    }

    if (body.kind === "ADD_COMMUNE") {
      const wilayaId = String(body.wilayaId || "");
      const nameAr = String(body.nameAr || "").trim();
      const nameFr = String(body.nameFr || nameAr).trim();
      const nameEn = String(body.nameEn || nameAr).trim();
      if (!wilayaId || !nameAr) {
        return NextResponse.json({ error: "الولاية واسم البلدية مطلوبان" }, { status: 400 });
      }
      const commune = await prisma.commune.create({
        data: { wilayaId, nameAr, nameFr, nameEn },
      });
      return NextResponse.json({ commune, message: "تمت إضافة البلدية" }, { status: 201 });
    }

    return NextResponse.json({ error: "نوع عملية غير معروف" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تنفيذ الإجراء" }, { status: 500 });
  }
}
