import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/uploads";
import { notifyOwners } from "@/lib/notifications";
import { PlanType, RequestStatus, RequestType, PaymentStatus } from "@prisma/client";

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

    const planTypeRaw = String(formData.get("planType") || "MONTHLY").toUpperCase();
    const planType = planTypeRaw === "YEARLY" ? PlanType.YEARLY : PlanType.MONTHLY;
    const requestTypeRaw = String(formData.get("requestType") || "NEW_TEACHER").toUpperCase();
    const requestType =
      requestTypeRaw === "RENEWAL" ? RequestType.RENEWAL : RequestType.NEW_TEACHER;

    const fullName = String(formData.get("fullName") || user.name).trim();
    const phone = String(formData.get("phone") || "").trim();
    const wilayaId = String(formData.get("wilayaId") || "").trim() || null;
    const communeId = String(formData.get("communeId") || "").trim() || null;
    const parseIds = (raw: FormDataEntryValue | null): string[] => {
      try {
        const parsed = JSON.parse(String(raw || "[]"));
        return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
      } catch {
        return [];
      }
    };
    const requestedSubjectIds = parseIds(formData.get("subjectIds"));
    const requestedYearIds = parseIds(formData.get("schoolYearIds"));
    const subjectRows = requestedSubjectIds.length
      ? await prisma.subject.findMany({ where: { id: { in: requestedSubjectIds } } })
      : [];
    const yearRows = requestedYearIds.length
      ? await prisma.schoolYear.findMany({ where: { id: { in: requestedYearIds } } })
      : [];
    const subjectIds = subjectRows.map((s) => s.id);
    const schoolYearIds = yearRows.map((y) => y.id);
    let subjectsSummary = String(formData.get("subjectsSummary") || "").trim();
    if (subjectRows.length || yearRows.length) {
      subjectsSummary = [
        subjectRows.map((s) => s.nameAr).join("، "),
        yearRows.map((y) => y.nameAr).join("، "),
      ]
        .filter(Boolean)
        .join(" | ");
    }
    const bio = String(formData.get("bio") || "").trim();
    const paymentMethod = String(formData.get("paymentMethod") || "BaridiMob").trim();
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

    if (!(proofFile instanceof File) || proofFile.size === 0) {
      return NextResponse.json(
        { error: "صورة إثبات الدفع إجبارية. يرجى رفع صورة وصل الدفع." },
        { status: 400 }
      );
    }

    let paymentProofUrl: string;
    try {
      paymentProofUrl = await saveUploadedImage(proofFile, "proofs");
    } catch (uploadErr) {
      const msg =
        uploadErr instanceof Error && uploadErr.message === "FILE_TOO_LARGE"
          ? "حجم صورة إثبات الدفع يتجاوز 5 ميغابايت"
          : "صيغة إثبات الدفع يجب أن تكون صورة (JPG / PNG / WEBP) بحد أقصى 5 ميغابايت";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    const amount =
      planType === PlanType.YEARLY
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
          status: RequestStatus.PENDING,
        },
      });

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
      bodyAr: `أرسل ${fullName} طلب ${planType === PlanType.YEARLY ? "اشتراك سنوي" : "اشتراك شهري"} بقيمة $${amount} عبر ${paymentMethod}.`,
      bodyFr: `${fullName} a envoyé une demande (${planType}, $${amount}).`,
      bodyEn: `${fullName} submitted a ${planType} request ($${amount}) via ${paymentMethod}.`,
      link: "/owner/requests",
    });

    return NextResponse.json(
      {
        request: created,
        message: "تم إرسال طلبك وإثبات الدفع بنجاح. سيتم تفعيل حسابك بعد مراجعة الأونر.",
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
