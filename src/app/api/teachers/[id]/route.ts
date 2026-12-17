import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";
import { SubscriptionStatus, UserRole } from "@prisma/client";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await syncExpiredSubscriptions();
    const { id } = await context.params;
    const sessionUser = await getSessionUser();
    const now = new Date();

    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, status: true } },
        wilaya: true,
        commune: true,
        subjects: { include: { subject: true } },
        schoolYears: { include: { schoolYear: { include: { educationLevel: true } } } },
        schedules: {
          where: { isActive: true },
          include: { subject: true, schoolYear: { include: { educationLevel: true } } },
        },
        subscriptions: {
          where: { status: SubscriptionStatus.ACTIVE, endDate: { gt: now } },
          take: 1,
        },
        reviews: {
          where: { isHidden: false },
          orderBy: { createdAt: "desc" },
          include: {
            student: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!teacher) {
      return NextResponse.json({ error: "الأستاذ غير موجود" }, { status: 404 });
    }

    const isOwnerOrSelf =
      sessionUser?.role === UserRole.OWNER || sessionUser?.id === teacher.userId;

    const isTrialActive = Boolean(teacher.trialEndsAt && teacher.trialEndsAt > now);
    const isPubliclyActive =
      teacher.isSearchVisible &&
      teacher.user.status === "ACTIVE" &&
      (teacher.subscriptions.length > 0 || isTrialActive);

    if (!isPubliclyActive && !isOwnerOrSelf) {
      return NextResponse.json(
        { error: "ملف هذا الأستاذ غير متاح حالياً" },
        { status: 404 }
      );
    }

    // Increment profile views only for non-owner/non-self public visits
    if (!isOwnerOrSelf) {
      await prisma.teacherProfile.update({
        where: { id: teacher.id },
        data: { profileViews: { increment: 1 } },
      });
    }

    // Check if current logged-in user can review (has sent an inquiry & hasn't reviewed yet)
    let canSubmitReview = false;
    let hasReviewed = false;
    let hasInteracted = false;

    if (sessionUser && sessionUser.id !== teacher.userId) {
      const [existingReview, existingInquiry] = await Promise.all([
        prisma.review.findUnique({
          where: {
            teacherId_studentId: {
              teacherId: teacher.id,
              studentId: sessionUser.id,
            },
          },
          select: { id: true },
        }),
        prisma.inquiry.findFirst({
          where: {
            teacherId: teacher.id,
            studentId: sessionUser.id,
          },
          select: { id: true },
        }),
      ]);

      hasReviewed = Boolean(existingReview);
      hasInteracted = Boolean(existingInquiry);
      canSubmitReview = sessionUser.canReview && !hasReviewed && hasInteracted;
    }

    // Respect privacy settings
    return NextResponse.json({
      teacher: {
        id: teacher.id,
        fullName: teacher.fullName,
        avatarUrl: teacher.avatarUrl,
        bio: teacher.bio,
        phone: teacher.showPhonePublicly ? teacher.phone : null,
        contactEmail: teacher.showPhonePublicly ? teacher.contactEmail : null,
        whatsapp: teacher.showPhonePublicly ? teacher.whatsapp : null,
        facebookUrl: teacher.facebookUrl,
        teachingLocationDesc: teacher.teachingLocationDesc,
        approximateAddress: teacher.showExactLocation ? teacher.approximateAddress : null,
        mapUrl: teacher.mapUrl || null,
        showPhonePublicly: teacher.showPhonePublicly,
        availabilityStatus: teacher.availabilityStatus,
        teachingMode: teacher.teachingMode,
        lessonTypes: teacher.lessonTypes,
        wilaya: teacher.wilaya,
        commune: teacher.commune,
        isFeatured: teacher.isFeatured,
        isSearchVisible: teacher.isSearchVisible,
        profileViews: teacher.profileViews + (isOwnerOrSelf ? 0 : 1),
        averageRating: teacher.averageRating,
        totalReviews: teacher.totalReviews,
        subjects: teacher.subjects.map((s) => s.subject),
        schoolYears: teacher.schoolYears.map((y) => y.schoolYear),
        schedules: teacher.schedules,
        reviews: teacher.reviews,
      },
      viewerEligibility: {
        isAuthenticated: Boolean(sessionUser),
        isOwnProfile: sessionUser?.id === teacher.userId,
        hasInteracted,
        hasReviewed,
        canSubmitReview,
      },
    });
  } catch (err) {
    console.error("GET /api/teachers/[id] error:", err);
    return NextResponse.json({ error: "فشل تحميل ملف الأستاذ" }, { status: 500 });
  }
}
