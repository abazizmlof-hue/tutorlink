"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import {
  AVAILABILITY_LABELS,
  BOOKING_STATUS_LABELS,
  DAY_LABELS,
  DAY_ORDER,
  LESSON_TYPE_LABELS,
  pickName,
  TEACHING_MODE_LABELS,
} from "@/lib/i18n";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flag,
  GraduationCap,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Monitor,
  Phone,
  Send,
  ShieldAlert,
  Star,
} from "lucide-react";

interface TeacherDetail {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  bio: string;
  yearsOfExperience: number;
  phone: string | null;
  contactEmail: string | null;
  whatsapp: string | null;
  facebookUrl: string;
  teachingLocationDesc: string;
  approximateAddress: string | null;
  mapUrl?: string | null;
  availabilityStatus: string;
  teachingMode: string;
  lessonTypes: string;
  wilaya?: { id: string; code: string; nameAr: string; nameFr: string; nameEn: string } | null;
  commune?: { id: string; nameAr: string; nameFr: string; nameEn: string } | null;
  averageRating: number;
  totalReviews: number;
  profileViews: number;
  subjects: Array<{ id: string; nameAr: string; nameFr: string; nameEn: string }>;
  schoolYears: Array<{
    id: string;
    nameAr: string;
    nameFr: string;
    nameEn: string;
    educationLevel: { id: string; nameAr: string; nameFr: string; nameEn: string };
  }>;
  schedules: Array<{
    id: string;
    dayOfWeek: string;
    startTime: string;
    durationMinutes: number;
    bookingStatus: string;
    notes: string;
    subject: { id: string; nameAr: string; nameFr: string; nameEn: string };
    schoolYear: { id: string; nameAr: string; nameFr: string; nameEn: string };
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    isVerifiedInteraction: boolean;
    createdAt: string;
    student: { id: string; name: string };
  }>;
}

export default function TeacherProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { lang, user, notifySuccess, notifyError } = useApp();

  const [teacher, setTeacher] = useState<TeacherDetail | null>(null);
  const [eligibility, setEligibility] = useState({
    isAuthenticated: false,
    isOwnProfile: false,
    hasInteracted: false,
    hasReviewed: false,
    canSubmitReview: false,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Inquiry form state
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [shareConsent, setShareConsent] = useState(true);
  const [subjectId, setSubjectId] = useState("");
  const [schoolYearId, setSchoolYearId] = useState("");
  const [wilayaId, setWilayaId] = useState("");
  const [communeId, setCommuneId] = useState("");
  const [message, setMessage] = useState("");
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [wilayas, setWilayas] = useState<
    Array<{
      id: string;
      code: string;
      nameAr: string;
      nameFr: string;
      nameEn: string;
      communes: Array<{ id: string; nameAr: string; nameFr: string; nameEn: string }>;
    }>
  >([]);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Report modal state
  const [reportReviewId, setReportReviewId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");

  const loadTeacher = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/teachers/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "تعذر تحميل ملف الأستاذ");
      } else {
        setTeacher(data.teacher);
        setEligibility(data.viewerEligibility);
      }
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTeacher();
  }, [loadTeacher]);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((m) => setWilayas(m.wilayas || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.name);
      setSenderPhone((prev) => prev || (user as { phone?: string }).phone || "");
    }
  }, [user]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingInquiry(true);
    try {
      const res = await fetch(`/api/teachers/${id}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderPhone,
          shareContactConsent: shareConsent,
          subjectId,
          schoolYearId,
          wilayaId,
          communeId,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر إرسال التقديم");
      } else {
        notifySuccess(data.message || "تم إرسال التقديم بنجاح");
        setMessage("");
        setSubjectId("");
        setSchoolYearId("");
        setWilayaId("");
        setCommuneId("");
        await loadTeacher();
      }
    } finally {
      setSendingInquiry(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/teachers/${id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر نشر التقييم");
      } else {
        notifySuccess("شكراً لك! تم نشر تقييمك بنجاح");
        setComment("");
        await loadTeacher();
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReviewId) return;
    const res = await fetch(`/api/reviews/${reportReviewId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyError(data.error || "تعذر إرسال البلاغ");
    } else {
      notifySuccess("تم إرسال البلاغ لمراجعته من طرف إدارة المنصة");
      setReportReviewId(null);
      setReportReason("");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-6xl w-full p-8 space-y-6">
          <div className="h-52 rounded-3xl bg-white animate-pulse border border-slate-200" />
          <div className="h-80 rounded-3xl bg-white animate-pulse border border-slate-200" />
        </div>
      </div>
    );
  }

  if (errorMsg || !teacher) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-xl my-20 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-lg font-bold text-slate-800">{errorMsg}</p>
          <Link href="/teachers" className="mt-4 inline-block text-sm font-bold text-teal-700 hover:underline">
            {lang === "ar" ? "العودة للبحث عن الأساتذة" : "Back to search"}
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const wilayaOptions =
    wilayas.length > 0
      ? wilayas
      : teacher.wilaya
        ? [
            {
              ...teacher.wilaya,
              communes: teacher.commune ? [teacher.commune] : [],
            },
          ]
        : [];
  const communeOptions = wilayaOptions.find((w) => w.id === wilayaId)?.communes ?? [];

  const formReady =
    senderName.trim().length >= 2 &&
    senderPhone.trim().length >= 8 &&
    message.trim().length >= 10 &&
    wilayaId !== "" &&
    communeId !== "" &&
    (teacher.subjects.length === 0 || subjectId !== "") &&
    (teacher.schoolYears.length === 0 || schoolYearId !== "");

  const sortedSchedules = [...teacher.schedules].sort((a, b) => {
    const dayDiff =
      DAY_ORDER.indexOf(a.dayOfWeek as (typeof DAY_ORDER)[number]) -
      DAY_ORDER.indexOf(b.dayOfWeek as (typeof DAY_ORDER)[number]);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  });

  const initials = teacher.fullName
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Header Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {teacher.avatarUrl ? (
              <img
                src={teacher.avatarUrl}
                alt={teacher.fullName}
                className="h-28 w-28 rounded-3xl object-cover ring-4 ring-teal-50 shrink-0"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-600 to-emerald-800 text-3xl font-extrabold text-white shrink-0">
                {initials || "TL"}
              </div>
            )}

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {teacher.fullName}
                </h1>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                  {AVAILABILITY_LABELS[teacher.availabilityStatus]?.[lang] || teacher.availabilityStatus}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                {teacher.totalReviews > 0 ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-600">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    {teacher.averageRating.toFixed(1)} / 5
                    <span className="text-slate-400 font-normal">
                      ({teacher.totalReviews} {lang === "ar" ? "تقييم" : "reviews"})
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-400">
                    {lang === "ar" ? "بلا تقييم" : "No reviews yet"}
                  </span>
                )}
                {teacher.yearsOfExperience > 0 && (
                  <span>
                    {lang === "ar"
                      ? `${teacher.yearsOfExperience} سنوات خبرة`
                      : `${teacher.yearsOfExperience} yrs exp.`}
                  </span>
                )}
                {(teacher.wilaya || teacher.commune) && (
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {teacher.wilaya ? pickName(teacher.wilaya, lang) : ""}
                    {teacher.commune ? ` - ${pickName(teacher.commune, lang)}` : ""}
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {teacher.bio || (lang === "ar" ? "أستاذ دروس خصوصية في الجزائر." : "")}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {teacher.subjects.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {pickName(s, lang)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left/Main column: Teaching info, Schedule, Reviews */}
          <div className="lg:col-span-2 space-y-8">
            {/* Teaching & Location Details */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ar" ? "معلومات التدريس والموقع" : "Teaching & Location Information"}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold text-slate-500 mb-1">
                    {lang === "ar" ? "طريقة تقديم الدروس" : "Delivery Mode"}
                  </p>
                  <p className="font-bold text-slate-800 flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-teal-600" />
                    {TEACHING_MODE_LABELS[teacher.teachingMode]?.[lang]}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold text-slate-500 mb-1">
                    {lang === "ar" ? "نوع الحصص" : "Lesson Types"}
                  </p>
                  <p className="font-bold text-slate-800 flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-teal-600" />
                    {LESSON_TYPE_LABELS[teacher.lessonTypes]?.[lang]}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-500 mb-2">
                  {lang === "ar" ? "السنوات والمستويات الدراسية" : "School Years & Levels"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {teacher.schoolYears.map((y) => (
                    <span
                      key={y.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {pickName(y, lang)}
                    </span>
                  ))}
                </div>
              </div>

              {(teacher.teachingLocationDesc || teacher.approximateAddress) && (
                <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 space-y-1">
                  <p className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {lang === "ar" ? "مكان تقديم الدروس" : "Teaching Location"}
                  </p>
                  {teacher.teachingLocationDesc && (
                    <p className="text-sm font-semibold text-slate-800">{teacher.teachingLocationDesc}</p>
                  )}
                  {teacher.approximateAddress && (
                    <p className="text-xs text-slate-600">{teacher.approximateAddress}</p>
                  )}
                </div>
              )}

              {teacher.mapUrl && (
                <a
                  href={teacher.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-3 text-sm font-bold text-white hover:bg-teal-800 transition"
                >
                  <MapPin className="h-4 w-4" />
                  {lang === "ar" ? "افتح موقع الأستاذ على Google Maps" : "Open tutor location on Google Maps"}
                </a>
              )}
            </section>

            {/* Weekly Schedule */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-teal-700" />
                  {lang === "ar" ? "جدول الحصص الأسبوعي" : "Weekly Teaching Schedule"}
                </h2>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  {lang === "ar"
                    ? "يميز الجدول أدناه بين مواعيد الحصص المعلنة وحالة التوفر الفعلية للتسجيل (متاح / محدود / مكتمل)."
                    : "Each slot explicitly indicates whether enrollment is open, limited, or full."}
                </span>
              </div>

              {sortedSchedules.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  {lang === "ar" ? "لم يضف الأستاذ جدول حصص بعد." : "No schedule slots published yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-xs">
                        <th className="py-3 px-3 text-start">{lang === "ar" ? "اليوم" : "Day"}</th>
                        <th className="py-3 px-3 text-start">{lang === "ar" ? "التوقيت" : "Time"}</th>
                        <th className="py-3 px-3 text-start">{lang === "ar" ? "المادة" : "Subject"}</th>
                        <th className="py-3 px-3 text-start">{lang === "ar" ? "السنة" : "Year"}</th>
                        <th className="py-3 px-3 text-start">{lang === "ar" ? "حالة التسجيل" : "Availability"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedSchedules.map((slot) => (
                        <tr key={slot.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-bold text-slate-900">
                            {DAY_LABELS[slot.dayOfWeek]?.[lang] || slot.dayOfWeek}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-xs font-semibold text-slate-700 dark:text-slate-200">
                            <span dir="ltr" className="font-mono">{slot.startTime}</span>
                            <span className="text-slate-400 dark:text-slate-400">
                              {" · "}
                              {slot.durationMinutes} {lang === "ar" ? "دقيقة" : "min"}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-teal-800">
                            {pickName(slot.subject, lang)}
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            {pickName(slot.schoolYear, lang)}
                            {slot.notes && (
                              <p className="text-[11px] text-slate-400 mt-0.5">{slot.notes}</p>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                slot.bookingStatus === "OPEN"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : slot.bookingStatus === "LIMITED"
                                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                                    : "bg-slate-100 text-slate-600 border border-slate-200"
                              }`}
                            >
                              {BOOKING_STATUS_LABELS[slot.bookingStatus]?.[lang]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Reviews Section */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ar" ? "تقييمات التلاميذ والأولياء" : "Student & Parent Reviews"}
                </h2>
                {teacher.totalReviews > 0 ? (
                  <div className="text-sm font-bold text-amber-600 flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-amber-400" />
                    <span>{teacher.averageRating.toFixed(1)} / 5</span>
                    <span className="text-slate-400 font-normal">({teacher.totalReviews})</span>
                  </div>
                ) : (
                  <span className="text-sm text-slate-400">
                    {lang === "ar" ? "بلا تقييم" : "No reviews yet"}
                  </span>
                )}
              </div>

              {/* Verified Review Form */}
              {!eligibility.isOwnProfile && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  {!eligibility.isAuthenticated ? (
                    <p className="text-xs text-slate-600">
                      {lang === "ar" ? "يرجى " : "Please "}
                      <Link href="/auth/signin" className="font-bold text-teal-700 underline">
                        {lang === "ar" ? "تسجيل الدخول" : "sign in"}
                      </Link>
                      {lang === "ar"
                        ? " والتواصل مع الأستاذ لتتمكن من تقييم تجربتك بموثوقية."
                        : " and send an inquiry to leave a verified review."}
                    </p>
                  ) : eligibility.hasReviewed ? (
                    <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      {lang === "ar" ? "لقد أضفت تقييمك لهذا الأستاذ بالفعل." : "You already reviewed this tutor."}
                    </p>
                  ) : !eligibility.hasInteracted ? (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                      {lang === "ar"
                        ? "لضمان مصداقية التقييمات، يتاح التقييم فقط بعد إرسال تقديم والتعامل مع الأستاذ."
                        : "To prevent fake reviews, only users who have contacted this tutor can submit a review."}
                    </p>
                  ) : (
                    <form onSubmit={handleReviewSubmit} className="space-y-3">
                      <p className="text-sm font-bold text-slate-800">
                        {lang === "ar" ? "أضف تقييمك الموثق" : "Leave a Verified Review"}
                      </p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`h-6 w-6 ${
                                star <= rating
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-slate-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        required
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={
                          lang === "ar" ? "شارك تجربتك مع الأستاذ..." : "Share your experience..."
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                      />
                      <button
                        disabled={submittingReview}
                        type="submit"
                        className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        {submittingReview ? "..." : lang === "ar" ? "نشر التقييم" : "Submit Review"}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Reviews list */}
              <div className="space-y-4">
                {teacher.reviews.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {lang === "ar" ? "لا توجد تقييمات بعد." : "No reviews yet."}
                  </p>
                ) : (
                  teacher.reviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{rev.student.name}</span>
                          {rev.isVerifiedInteraction && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {lang === "ar" ? "تفاعل موثق" : "Verified"}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            ))}
                          </div>
                          {user && (
                            <button
                              onClick={() => setReportReviewId(rev.id)}
                              className="text-slate-400 hover:text-rose-600"
                              title={lang === "ar" ? "إبلاغ عن تعليق مسيء" : "Report"}
                            >
                              <Flag className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right column: Contact & Inquiry Form */}
          <div className="space-y-6">
            {/* Direct Contact Card */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ar" ? "معلومات التواصل" : "Contact Information"}
              </h2>
              <div className="space-y-3 text-sm">
                {teacher.phone ? (
                  <a
                    href={`tel:${teacher.phone}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-800 hover:border-teal-400 transition"
                  >
                    <Phone className="h-4 w-4 text-teal-700" />
                    <span dir="ltr">{teacher.phone}</span>
                  </a>
                ) : (
                  <p className="text-xs text-slate-500">
                    {lang === "ar"
                      ? "يفضل الأستاذ استقبال التقديمات عبر النموذج أدناه."
                      : "Tutor prefers submissions via the form below."}
                  </p>
                )}

                {teacher.whatsapp && (
                  <a
                    href={`https://wa.me/${teacher.whatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {teacher.contactEmail && (
                  <a
                    href={`mailto:${teacher.contactEmail}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Mail className="h-4 w-4 text-slate-500" />
                    <span className="truncate">{teacher.contactEmail}</span>
                  </a>
                )}
              </div>
            </section>

            {/* Submission Form — no account needed */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ar" ? "تقديم للأستاذ" : "Submit a request"}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "ar"
                  ? "لا تحتاج إلى حساب لإرسال تقديمك."
                  : "You do not need an account to submit."}
              </p>
              <form onSubmit={handleInquirySubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {lang === "ar" ? "الاسم (التلميذ أو الولي)" : "Name"}
                  </label>
                  <input
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {lang === "ar" ? "رقم الهاتف *" : "Phone *"}
                  </label>
                  <input
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="0550..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                {teacher.subjects.length > 0 && (
                  <select
                    required
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <option value="">{lang === "ar" ? "اختر المادة *" : "Subject *"}</option>
                    {teacher.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pickName(s, lang)}
                      </option>
                    ))}
                  </select>
                )}

                {teacher.schoolYears.length > 0 && (
                  <select
                    required
                    value={schoolYearId}
                    onChange={(e) => setSchoolYearId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <option value="">{lang === "ar" ? "اختر السنة الدراسية *" : "School Year *"}</option>
                    {teacher.schoolYears.map((y) => (
                      <option key={y.id} value={y.id}>
                        {pickName(y, lang)}
                      </option>
                    ))}
                  </select>
                )}

                {/* Wilaya & Commune - Required */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {lang === "ar" ? "الولاية *" : "Wilaya *"}
                    </label>
                    <select
                      required
                      value={wilayaId}
                      onChange={(e) => {
                        setWilayaId(e.target.value);
                        setCommuneId("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      <option value="">{lang === "ar" ? "اختر الولاية" : "Select Wilaya"}</option>
                      {wilayaOptions.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.code} - {pickName(w, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {lang === "ar" ? "البلدية *" : "Commune *"}
                    </label>
                    <select
                      required
                      value={communeId}
                      disabled={!wilayaId}
                      onChange={(e) => setCommuneId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-50 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      <option value="">{lang === "ar" ? "اختر البلدية" : "Select Commune"}</option>
                      {communeOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {pickName(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "اكتب طلبك حول التوقيت أو طريقة التدريس..."
                      : "Write your question..."
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
                />

                <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareConsent}
                    onChange={(e) => setShareConsent(e.target.checked)}
                    className="mt-0.5 rounded text-teal-700"
                  />
                  <span>
                    {lang === "ar"
                      ? "أوافق على مشاركة رقم هاتفي مع الأستاذ للرد على تقديمي."
                      : "I consent to sharing my contact info with this tutor."}
                  </span>
                </label>

                {!formReady && (
                  <p className="text-[11px] font-semibold text-amber-700">
                    {lang === "ar"
                      ? "أكمل جميع الحقول المطلوبة لتفعيل زر الإرسال."
                      : "Fill in every required field to enable sending."}
                  </p>
                )}

                <button
                  disabled={sendingInquiry || !formReady}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {sendingInquiry ? "..." : lang === "ar" ? "إرسال التقديم" : "Send request"}
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>

      {/* Report Modal */}
      {reportReviewId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {lang === "ar" ? "الإبلاغ عن تعليق مسيء" : "Report Review"}
            </h3>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder={lang === "ar" ? "اذكر سبب البلاغ..." : "Reason for reporting..."}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-teal-600 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportReviewId(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                {lang === "ar" ? "إرسال البلاغ" : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
}
