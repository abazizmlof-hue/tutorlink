import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/uploads";
import { notifyOwners } from "@/lib/notifications";
import { parseIdList } from "@/lib/teacher-request";
import { isFreeOfferActive, FREE_OFFER_TRIAL_DAYS } from "@/lib/free-offer";
import { validateSubjectLevels } from "@/lib/subject-levels-server";
import { getClientIp } from "@/lib/rate-limit";
import { normalizeIp, isTeacherIpUsed, IP_USED_ERROR } from "@/lib/ip-guard";
import { PlanType, RequestStatus, RequestType, PaymentStatus, UserRole } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireAuth();
    const requests = await prisma.teacherRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        wilaya: true,
        commune: true,
        payment: true,
      },
    });
    return NextResponse.json({ requests });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: err.status });
    }
    return NextResponse.json({ error: "تعذر تحميل الطلبات" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const formData = await req.formData();
    const ip = normalizeIp(getClientIp(req));

    const planTypeRaw = String(formData.get("planType") || "MONTHLY").toUpperCase();
    const planType = planTypeRaw === "YEARLY" ? PlanType.YEARLY : PlanType.MONTHLY;
    const requestTypeRaw = String(formData.get("requestType") || "NEW_TEACHER").toUpperCase();
    const requestType =
      requestTypeRaw === "RENEWAL" ? RequestType.RENEWAL : RequestType.NEW_TEACHER;

    const isFreeTrial = String(formData.get("freeTrial") || "") === "true";
    if (isFreeTrial) {
      if (!isFreeOfferActive()) {
        return NextResponse.json({ error: "انتهى عرض الانضمام المجاني" }, { status: 400 });
      }
      if (user.teacherProfile || user.role === UserRole.TEACHER) {
        return NextResponse.json(
          { error: "عرض الانضمام المجاني مخصص للأساتذة الجدد فقط" },
          { status: 400 }
        );
      }
    }

    let fullName = String(formData.get("fullName") || user.name).trim();
    let phone = String(formData.get("phone") || "").trim();
    let wilayaId = String(formData.get("wilayaId") || "").trim() || null;
    let communeId = String(formData.get("communeId") || "").trim() || null;
    let requestedSubjectIds = parseIdList(String(formData.get("subjectIds") || "[]"));
    let requestedYearIds = parseIdList(String(formData.get("schoolYearIds") || "[]"));
    let bio = String(formData.get("bio") || "").trim();

    // Renewal requests reuse the existing teacher profile data
    if (requestType === RequestType.RENEWAL && user.teacherProfile) {
      const profile = await prisma.teacherProfile.findUnique({
        where: { id: user.teacherProfile.id },
        include: {
          subjects: { select: { subjectId: true } },
          schoolYears: { select: { schoolYearId: true } },
        },
      });
      if (profile) {
        fullName = profile.fullName || fullName;
        phone = phone || profile.phone;
        wilayaId = wilayaId || profile.wilayaId;
        communeId = communeId || profile.communeId;
        bio = bio || profile.bio;
        if (requestedSubjectIds.length === 0) {
          requestedSubjectIds = profile.subjects.map((s) => s.subjectId);
        }
        if (requestedYearIds.length === 0) {
          requestedYearIds = profile.schoolYears.map((y) => y.schoolYearId);
        }
      }
    }
    const subjectRows = requestedSubjectIds.length
      ? await prisma.subject.findMany({ where: { id: { in: requestedSubjectIds } } })
      : [];
    const yearRows = requestedYearIds.length
      ? await prisma.schoolYear.findMany({ where: { id: { in: requestedYearIds } } })
      : [];
    const subjectIds = subjectRows.map((s) => s.id);
    const schoolYearIds = yearRows.map((y) => y.id);
    if (requestType === RequestType.NEW_TEACHER) {
      if (!wilayaId || !communeId) {
        return NextResponse.json(
          { error: "يرجى اختيار الولاية والبلدية" },
          { status: 400 }
        );
      }
      if (subjectIds.length === 0 || schoolYearIds.length === 0) {
        return NextResponse.json(
          { error: "يرجى اختيار مادة واحدة على الأقل ومستوى أو سنة دراسية واحدة على الأقل" },
          { status: 400 }
        );
      }
    }
    const levelError = await validateSubjectLevels(prisma, subjectIds, schoolYearIds);
    if (levelError) {
      return NextResponse.json({ error: levelError }, { status: 400 });
    }
    let subjectsSummary = String(formData.get("subjectsSummary") || "").trim();
    if (subjectRows.length || yearRows.length) {
      subjectsSummary = [
        subjectRows.map((s) => s.nameAr).join("، "),
        yearRows.map((y) => y.nameAr).join("، "),
      ]
        .filter(Boolean)
        .join(" | ");
    }
    const paymentMethod = isFreeTrial
      ? "Free Trial"
      : String(formData.get("paymentMethod") || "BaridiMob").trim();
    const paymentNote = String(formData.get("paymentNote") || "").trim();
    const referenceCode = String(formData.get("referenceCode") || "").trim();
    const proofFile = formData.get("proofFile");

    if (fullName.length < 2 || phone.length < 8) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم الكامل ورقم الهاتف بشكل صحيح" },
        { status: 400 }
      );
    }

    // Prevent duplicate pending request of same type
    const existingPending = await prisma.teacherRequest.findFirst({
      where: { userId: user.id, status: RequestStatus.PENDING },
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "لديك طلب قيد المراجعة بالفعل من طرف الإدارة" },
        { status: 409 }
      );
    }

    // One teacher account per IP: check pending/approved requests and teacher profiles
    if (requestType === RequestType.NEW_TEACHER && ip) {
      if (await isTeacherIpUsed(prisma, ip, user.id)) {
        return NextResponse.json({ error: IP_USED_ERROR }, { status: 409 });
      }
    }

    let paymentProofUrl: string | null = null;
    if (!isFreeTrial) {
      if (!(proofFile instanceof File) || proofFile.size === 0) {
        return NextResponse.json(
          { error: "صورة إثبات الدفع إجبارية. يرجى رفع صورة وصل الدفع." },
          { status: 400 }
        );
      }
      try {
        paymentProofUrl = await saveUploadedImage(proofFile, "proofs");
      } catch (uploadErr) {
        const msg =
          uploadErr instanceof Error && uploadErr.message === "FILE_TOO_LARGE"
            ? "حجم صورة إثبات الدفع يتجاوز 5 ميغابايت"
            : "صيغة إثبات الدفع يجب أن تكون صورة (JPG / PNG / WEBP) بحد أقصى 5 ميغابايت";
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    const amount = isFreeTrial
      ? 0
      : planType === PlanType.YEARLY
        ? (settings?.yearlyPrice ?? 169.88)
        : (settings?.monthlyPrice ?? 14.99);

    const created = await prisma.$transaction(async (tx) => {
      const request = await tx.teacherRequest.create({
        data: {
          userId: user.id,
          planType,
          amount,
          requestType,
          fullName,
          phone,
          wilayaId,
          communeId,
          subjectsSummary,
          subjectIds: JSON.stringify(subjectIds),
          schoolYearIds: JSON.stringify(schoolYearIds),
          bio,
          paymentMethod,
          paymentProofUrl,
          paymentNote,
          isFreeTrial,
          ip,
          status: RequestStatus.PENDING,
        },
      });

      if (!isFreeTrial) {
        await tx.payment.create({
          data: {
            userId: user.id,
            teacherId: user.teacherProfile?.id ?? null,
            requestId: request.id,
            amount,
            planType,
            paymentMethod,
            proofUrl: paymentProofUrl,
            referenceCode,
            status: PaymentStatus.PENDING,
            notes: paymentNote,
          },
        });
      }

      return request;
    });

    await notifyOwners({
      type: requestType === RequestType.RENEWAL ? "RENEWAL_REQUEST" : "NEW_TEACHER_REQUEST",
      titleAr:
        requestType === RequestType.RENEWAL ? "طلب تجديد اشتراك أستاذ" : "طلب انضمام أستاذ جديد",
      titleFr:
        requestType === RequestType.RENEWAL
          ? "Demande de renouvellement"
          : "Nouvelle demande d'enseignant",
      titleEn:
        requestType === RequestType.RENEWAL
          ? "Teacher renewal request"
          : "New teacher join request",
      bodyAr: isFreeTrial
        ? `أرسل ${fullName} طلب انضمام مجاني (تجربة ${FREE_OFFER_TRIAL_DAYS} يوم).`
        : `أرسل ${fullName} طلب ${planType === PlanType.YEARLY ? "اشتراك سنوي" : "اشتراك شهري"} بقيمة $${amount} عبر ${paymentMethod}.`,
      bodyFr: isFreeTrial
        ? `${fullName} a envoyé une demande d'essai gratuit (${FREE_OFFER_TRIAL_DAYS} jours).`
        : `${fullName} a envoyé une demande (${planType}, $${amount}).`,
      bodyEn: isFreeTrial
        ? `${fullName} submitted a free trial request (${FREE_OFFER_TRIAL_DAYS} days).`
        : `${fullName} submitted a ${planType} request ($${amount}) via ${paymentMethod}.`,
      link: "/owner/requests",
    });

    return NextResponse.json(
      {
        request: created,
        message: isFreeTrial
          ? `تم إرسال طلب الانضمام المجاني بنجاح. سيتم تفعيل حسابك لمدة ${FREE_OFFER_TRIAL_DAYS} يوم بعد مراجعة الأونر.`
          : "تم إرسال طلبك وإثبات الدفع بنجاح. سيتم تفعيل حسابك بعد مراجعة الأونر.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: err.status });
    }
    console.error("POST /api/teacher-requests error:", err);
    return NextResponse.json({ error: "تعذر إرسال الطلب" }, { status: 500 });
  }
}
