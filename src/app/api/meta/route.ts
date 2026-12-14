import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [subjects, levels, wilayas, settings] = await Promise.all([
      prisma.subject.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
      }),
      prisma.educationLevel.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          schoolYears: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      }),
      prisma.wilaya.findMany({
        where: { isActive: true },
        orderBy: { code: "asc" },
        include: {
          communes: {
            where: { isActive: true },
            orderBy: { nameAr: "asc" },
          },
        },
      }),
      prisma.platformSetting.findUnique({
        where: { id: "default" },
        select: {
          siteName: true,
          siteTaglineAr: true,
          siteTaglineFr: true,
          siteTaglineEn: true,
          monthlyPrice: true,
          yearlyPrice: true,
          paymentInstructionsAr: true,
          paymentInstructionsFr: true,
          paymentInstructionsEn: true,
          ownerContactPhone: true,
          ownerContactWhatsApp: true,
          ownerContactEmail: true,
          ccpAccount: true,
          baridiMobRip: true,
        },
      }),
    ]);

    return NextResponse.json({ subjects, levels, wilayas, settings });
  } catch (err) {
    console.error("GET /api/meta error:", err);
    return NextResponse.json({ error: "فشل تحميل البيانات الأساسية" }, { status: 500 });
  }
}
