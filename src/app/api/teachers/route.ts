import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";
import { Prisma, SubscriptionStatus, TeachingMode, UserStatus } from "@prisma/client";

export async function GET(req: Request) {
  try {
    await syncExpiredSubscriptions();

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId") || "";
    const levelId = searchParams.get("levelId") || "";
    const schoolYearId = searchParams.get("schoolYearId") || "";
    const wilayaId = searchParams.get("wilayaId") || "";
    const communeId = searchParams.get("communeId") || "";
    const teachingMode = searchParams.get("teachingMode") || "";
    const q = (searchParams.get("q") || "").trim();
    const featured = searchParams.get("featured") === "true";

    const now = new Date();

    const where: Prisma.TeacherProfileWhereInput = {
      isSearchVisible: true,
      user: { status: UserStatus.ACTIVE },
      subscriptions: {
        some: {
          status: SubscriptionStatus.ACTIVE,
          endDate: { gt: now },
        },
      },
    };

    if (featured) {
      where.isFeatured = true;
    }

    if (wilayaId) where.wilayaId = wilayaId;
    if (communeId) where.communeId = communeId;
    if (
      teachingMode === TeachingMode.IN_PERSON ||
      teachingMode === TeachingMode.ONLINE ||
      teachingMode === TeachingMode.BOTH
    ) {
      where.teachingMode = teachingMode;
    }

    if (subjectId) {
      where.subjects = { some: { subjectId } };
    }

    if (schoolYearId) {
      where.schoolYears = { some: { schoolYearId } };
    } else if (levelId) {
      where.schoolYears = {
        some: {
          schoolYear: { educationLevelId: levelId },
        },
      };
    }

    if (q) {
      where.OR = [
        { fullName: { contains: q } },
        { bio: { contains: q } },
        { teachingLocationDesc: { contains: q } },
      ];
    }

    const teachers = await prisma.teacherProfile.findMany({
      where,
      orderBy: [{ isFeatured: "desc" }, { averageRating: "desc" }, { profileViews: "desc" }],
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        bio: true,
        yearsOfExperience: true,
        availabilityStatus: true,
        teachingMode: true,
        lessonTypes: true,
        isFeatured: true,
        averageRating: true,
        totalReviews: true,
        wilaya: { select: { id: true, code: true, nameAr: true, nameFr: true, nameEn: true } },
        commune: { select: { id: true, nameAr: true, nameFr: true, nameEn: true } },
        subjects: {
          select: {
            subject: { select: { id: true, slug: true, nameAr: true, nameFr: true, nameEn: true } },
          },
        },
        schoolYears: {
          select: {
            schoolYear: {
              select: {
                id: true,
                slug: true,
                nameAr: true,
                nameFr: true,
                nameEn: true,
                educationLevel: { select: { id: true, slug: true, nameAr: true, nameFr: true, nameEn: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ teachers });
  } catch (err) {
    console.error("GET /api/teachers error:", err);
    return NextResponse.json({ error: "فشل البحث عن الأساتذة" }, { status: 500 });
  }
}
