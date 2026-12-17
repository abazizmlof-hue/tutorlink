import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacher, AuthError } from "@/lib/auth";
import { getTeacherSubscriptionSummary } from "@/lib/subscriptions";
import { saveUploadedImage } from "@/lib/uploads";
import { applyRequestToProfile } from "@/lib/teacher-request";
import { validateSubjectLevels } from "@/lib/subject-levels-server";
import { AvailabilityStatus, LessonType, TeachingMode } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;
    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);

    // Backfill empty profile fields and missing subjects/years from the user's join requests
    const requests = await prisma.teacherRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    if (requests.length > 0) {
      await prisma.$transaction(async (tx) => {
        for (const request of requests) {
          await applyRequestToProfile(tx, teacherId, request);
        }
      });
    }

    const profile = await prisma.teacherProfile.findUniqueOrThrow({
      where: { id: teacherId },
      include: {
        wilaya: true,
        commune: true,
        subjects: { select: { subjectId: true } },
        schoolYears: { select: { schoolYearId: true } },
      },
    });
    if (!profile.contactEmail) {
      await prisma.teacherProfile.update({
        where: { id: teacherId },
        data: { contactEmail: user.email },
      });
      profile.contactEmail = user.email;
    }

    return NextResponse.json({
      profile: {
        ...profile,
        subjectIds: profile.subjects.map((s) => s.subjectId),
        schoolYearIds: profile.schoolYears.map((y) => y.schoolYearId),
      },
      subscriptionSummary,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "فشل تحميل الملف الشخصي" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireTeacher();
    const teacherId = user.teacherProfile!.id;

    // Enforce active subscription for profile edits
    const subscriptionSummary = await getTeacherSubscriptionSummary(teacherId);
    if (!subscriptionSummary.hasActive) {
      return NextResponse.json(
        { error: "انتهى اشتراكك أو تم إيقافه. يرجى تجديد الاشتراك لتعديل ملفك الشخصي." },
        { status: 403 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    let data: Record<string, unknown> = {};
    let avatarUrl: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const avatarFile = formData.get("avatarFile");
      if (avatarFile instanceof File && avatarFile.size > 0) {
        try {
          avatarUrl = await saveUploadedImage(avatarFile, "avatars");
        } catch {
          return NextResponse.json({ error: "صورة غير صالحة (الحد الأقصى 5MB)" }, { status: 400 });
        }
      }
      for (const [key, val] of formData.entries()) {
        if (key === "avatarFile") continue;
        if (key === "subjectIds" || key === "schoolYearIds") {
          try {
            data[key] = JSON.parse(String(val));
          } catch {
            data[key] = [];
          }
        } else {
          data[key] = val;
        }
      }
    } else {
      data = await req.json();
    }

    const fullName = String(data.fullName || "").trim();
    if (fullName.length < 2) {
      return NextResponse.json({ error: "الاسم الكامل مطلوب" }, { status: 400 });
    }

    const availabilityStatus = Object.values(AvailabilityStatus).includes(
      data.availabilityStatus as AvailabilityStatus
    )
      ? (data.availabilityStatus as AvailabilityStatus)
      : AvailabilityStatus.AVAILABLE;

    const teachingMode = Object.values(TeachingMode).includes(data.teachingMode as TeachingMode)
      ? (data.teachingMode as TeachingMode)
      : TeachingMode.IN_PERSON;

    const lessonTypes = Object.values(LessonType).includes(data.lessonTypes as LessonType)
      ? (data.lessonTypes as LessonType)
      : LessonType.BOTH;

    const toBool = (v: unknown, fallback: boolean) => {
      if (typeof v === "boolean") return v;
      if (v === "true") return true;
      if (v === "false") return false;
      return fallback;
    };

    const subjectIds = Array.isArray(data.subjectIds)
      ? (data.subjectIds as string[]).filter(Boolean)
      : null;
    const schoolYearIds = Array.isArray(data.schoolYearIds)
      ? (data.schoolYearIds as string[]).filter(Boolean)
      : null;

    if (subjectIds !== null || schoolYearIds !== null) {
      const current = await prisma.teacherProfile.findUniqueOrThrow({
        where: { id: teacherId },
        select: {
          subjects: { select: { subjectId: true } },
          schoolYears: { select: { schoolYearId: true } },
        },
      });
      const effectiveSubjectIds =
        subjectIds ?? current.subjects.map((s) => s.subjectId);
      const effectiveYearIds =
        schoolYearIds ?? current.schoolYears.map((y) => y.schoolYearId);
      const levelError = await validateSubjectLevels(
        prisma,
        effectiveSubjectIds,
        effectiveYearIds
      );
      if (levelError) {
        return NextResponse.json({ error: levelError }, { status: 400 });
      }
    }

    const rawMapUrl = String(data.mapUrl ?? "").trim();
    const mapUrl = /^https?:\/\//i.test(rawMapUrl) ? rawMapUrl.slice(0, 500) : "";

    const updated = await prisma.$transaction(async (tx) => {
      const prof = await tx.teacherProfile.update({
        where: { id: teacherId },
        data: {
          fullName,
          ...(avatarUrl ? { avatarUrl } : {}),
          bio: String(data.bio ?? ""),
          phone: String(data.phone ?? ""),
          contactEmail: String(data.contactEmail ?? ""),
          whatsapp: String(data.whatsapp ?? ""),
          facebookUrl: String(data.facebookUrl ?? ""),
          teachingLocationDesc: String(data.teachingLocationDesc ?? ""),
          approximateAddress: String(data.approximateAddress ?? ""),
          mapUrl,
          showPhonePublicly: toBool(data.showPhonePublicly, true),
          showExactLocation: toBool(data.showExactLocation, false),
          availabilityStatus,
          teachingMode,
          lessonTypes,
          wilayaId: data.wilayaId ? String(data.wilayaId) : null,
          communeId: data.communeId ? String(data.communeId) : null,
        },
      });

      if (subjectIds !== null) {
        await tx.teacherSubject.deleteMany({ where: { teacherId } });
        if (subjectIds.length > 0) {
          await tx.teacherSubject.createMany({
            data: subjectIds.map((subjectId) => ({ teacherId, subjectId })),
          });
        }
      }

      if (schoolYearIds !== null) {
        await tx.teacherSchoolYear.deleteMany({ where: { teacherId } });
        if (schoolYearIds.length > 0) {
          await tx.teacherSchoolYear.createMany({
            data: schoolYearIds.map((schoolYearId) => ({ teacherId, schoolYearId })),
          });
        }
      }

      return prof;
    });

    return NextResponse.json({ profile: updated, message: "تم تحديث الملف الشخصي بنجاح" });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PUT /api/teacher/profile error:", err);
    return NextResponse.json({ error: "فشل تحديث الملف الشخصي" }, { status: 500 });
  }
}
