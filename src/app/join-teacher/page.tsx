"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import { MetaLevel, MetaSubject, MetaWilaya } from "@/components/SearchBar";
import { pickName } from "@/lib/i18n";
import { compressImage } from "@/lib/image-compress";
import { isSubjectAllowedForLevel } from "@/lib/subject-levels";
import {
  FREE_OFFER_END_DATE,
  FREE_OFFER_TRIAL_DAYS,
  getDaysLeftUntil,
  getFreeOfferDaysLeft,
  getTrialEndDate,
  isFreeOfferActive,
} from "@/lib/free-offer";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Phone,
  Sparkles,
  Upload,
} from "lucide-react";

interface SettingsInfo {
  monthlyPrice: number;
  yearlyPrice: number;
  paymentInstructionsAr: string;
  paymentInstructionsFr: string;
  paymentInstructionsEn: string;
  ownerContactPhone: string;
  ownerContactWhatsApp: string;
  ownerContactEmail: string;
  ccpAccount: string;
  baridiMobRip: string;
}

interface MyRequest {
  id: string;
  planType: string;
  amount: number;
  isFreeTrial?: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  ownerNote: string;
  createdAt: string;
}

export default function JoinTeacherPage() {
  const { lang, user, notifySuccess, notifyError } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<"MONTHLY" | "YEARLY" | "FREE" | null>(null);
  const [offer, setOffer] = useState({
    active: false,
    daysLeft: 0,
    trialStart: "",
    trialEnd: "",
    trialDaysLeft: 0,
  });
  const [settings, setSettings] = useState<SettingsInfo | null>(null);
  const [wilayas, setWilayas] = useState<MetaWilaya[]>([]);
  const [subjects, setSubjects] = useState<MetaSubject[]>([]);
  const [levels, setLevels] = useState<MetaLevel[]>([]);
  const [myRequests, setMyRequests] = useState<MyRequest[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayaId, setWilayaId] = useState("");
  const [communeId, setCommuneId] = useState("");
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [schoolYearIds, setSchoolYearIds] = useState<string[]>([]);
  const [pickLevelId, setPickLevelId] = useState("");
  const [bio] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BaridiMob");
  const [referenceCode, setReferenceCode] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    const metaRes = await fetch("/api/meta");
    if (metaRes.ok) {
      const m = await metaRes.json();
      setSettings(m.settings);
      setWilayas(m.wilayas || []);
      setSubjects(m.subjects || []);
      setLevels(m.levels || []);
    }
    if (user) {
      const reqRes = await fetch("/api/teacher-requests");
      if (reqRes.ok) {
        const rd = await reqRes.json();
        setMyRequests(rd.requests || []);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    const now = new Date();
    const active = isFreeOfferActive(now);
    const trialEnd = getTrialEndDate(now);
    setOffer({
      active,
      daysLeft: getFreeOfferDaysLeft(now),
      trialStart: now.toISOString(),
      trialEnd: trialEnd.toISOString(),
      trialDaysLeft: getDaysLeftUntil(trialEnd, now),
    });
    if (active && new URLSearchParams(window.location.search).get("free") === "1") {
      setSelectedPlan("FREE");
    }
  }, []);

  useEffect(() => {
    if (user) {
      setFullName((p) => p || user.name);
    }
  }, [user]);

  const communes = useMemo(() => {
    return wilayas.find((w) => w.id === wilayaId)?.communes || [];
  }, [wilayas, wilayaId]);

  const yearLevelSlug = useMemo(() => {
    const map = new Map<string, string>();
    levels.forEach((l) => l.schoolYears.forEach((y) => map.set(y.id, l.slug)));
    return map;
  }, [levels]);

  const selectedLevelSlugs = useMemo(
    () =>
      Array.from(
        new Set(
          schoolYearIds
            .map((id) => yearLevelSlug.get(id))
            .filter((slug): slug is string => Boolean(slug))
        )
      ),
    [schoolYearIds, yearLevelSlug]
  );

  const subjectOptions = useMemo(
    () =>
      subjects.filter((s) =>
        selectedLevelSlugs.every((ls) => isSubjectAllowedForLevel(s.slug, ls))
      ),
    [subjects, selectedLevelSlugs]
  );

  const levelOptions = useMemo(
    () =>
      levels.filter((l) =>
        subjectIds.every((id) => {
          const s = subjects.find((x) => x.id === id);
          return !s || isSubjectAllowedForLevel(s.slug, l.slug);
        })
      ),
    [levels, subjectIds, subjects]
  );

  const pickerYears = useMemo(
    () => levelOptions.find((l) => l.id === pickLevelId)?.schoolYears || [],
    [levelOptions, pickLevelId]
  );
  const selectedSubjects = useMemo(
    () => subjects.filter((s) => subjectIds.includes(s.id)),
    [subjects, subjectIds]
  );
  const allYears = useMemo(() => levels.flatMap((l) => l.schoolYears), [levels]);
  const selectedYears = useMemo(
    () => allYears.filter((y) => schoolYearIds.includes(y.id)),
    [allYears, schoolYearIds]
  );

  const addSubject = (id: string) => {
    const s = subjects.find((x) => x.id === id);
    if (!id || !s || subjectIds.includes(id)) return;
    setSubjectIds((p) => [...p, id]);
    setSchoolYearIds((prev) =>
      prev.filter((yid) => {
        const ls = yearLevelSlug.get(yid);
        return !ls || isSubjectAllowedForLevel(s.slug, ls);
      })
    );
    const pickLevel = levels.find((l) => l.id === pickLevelId);
    if (pickLevel && !isSubjectAllowedForLevel(s.slug, pickLevel.slug)) {
      setPickLevelId("");
    }
  };
  const addYear = (id: string) => {
    const ls = yearLevelSlug.get(id);
    if (!id || !ls || schoolYearIds.includes(id)) return;
    setSchoolYearIds((p) => [...p, id]);
    setSubjectIds((prev) =>
      prev.filter((sid) => {
        const s = subjects.find((x) => x.id === sid);
        return !s || isSubjectAllowedForLevel(s.slug, ls);
      })
    );
  };

  const choosePlan = (plan: "MONTHLY" | "YEARLY" | "FREE") => {
    setSelectedPlan(plan);
    setTimeout(() => {
      document.getElementById("join-request-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const monthlyPrice = settings?.monthlyPrice ?? 14.99;
  const yearlyPrice = settings?.yearlyPrice ?? 169.88;
  const fullYearlyCompare = Number((monthlyPrice * 12).toFixed(2));

  const features = [
    lang === "ar" ? "إنشاء ملف شخصي احترافي للأستاذ" : "Professional teacher profile",
    lang === "ar" ? "الظهور في نتائج البحث في الجزائر" : "Appear in public search results",
    lang === "ar" ? "إضافة المواد والسنوات والمستويات" : "Add subjects, years & levels",
    lang === "ar" ? "تحديد الولاية والبلدية وموقع التدريس" : "Wilaya, commune & location info",
    lang === "ar" ? "إنشاء وتحديث جدول الحصص الأسبوعي" : "Manage weekly class schedule",
    lang === "ar" ? "استقبال تقديمات التلاميذ وتقييماتهم" : "Receive student requests & reviews",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!user) {
      notifyError(lang === "ar" ? "يرجى تسجيل الدخول أولاً" : "Please sign in first");
      return;
    }
    if (!wilayaId || !communeId) {
      notifyError(lang === "ar" ? "اختر الولاية والبلدية" : "Select your wilaya and commune");
      return;
    }
    if (subjectIds.length === 0) {
      notifyError(lang === "ar" ? "اختر مادة واحدة على الأقل" : "Select at least one subject");
      return;
    }
    if (schoolYearIds.length === 0) {
      notifyError(lang === "ar" ? "اختر مستوى أو سنة دراسية واحدة على الأقل" : "Select at least one level or school year");
      return;
    }
    if (selectedPlan !== "FREE" && !proofFile) {
      notifyError(
        lang === "ar"
          ? "صورة إثبات الدفع إجبارية. يرجى رفع صورة وصل الدفع."
          : lang === "fr"
            ? "L'image de preuve de paiement est obligatoire."
            : "Payment proof image is required."
      );
      return;
    }
    const summary = [
      selectedSubjects.map((s) => pickName(s, lang)).join("، "),
      selectedYears.map((y) => pickName(y, lang)).join("، "),
    ]
      .filter(Boolean)
      .join(" | ");
    setSubmitting(true);
    try {
      const isFree = selectedPlan === "FREE";
      const fd = new FormData();
      fd.append("planType", isFree ? "MONTHLY" : selectedPlan);
      fd.append("requestType", isFree ? "NEW_TEACHER" : user.role === "TEACHER" ? "RENEWAL" : "NEW_TEACHER");
      fd.append("freeTrial", isFree ? "true" : "false");
      fd.append("fullName", fullName);
      fd.append("phone", phone);
      fd.append("wilayaId", wilayaId);
      fd.append("communeId", communeId);
      fd.append("subjectsSummary", summary);
      fd.append("subjectIds", JSON.stringify(subjectIds));
      fd.append("schoolYearIds", JSON.stringify(schoolYearIds));
      fd.append("bio", bio);
      if (!isFree) {
        fd.append("paymentMethod", paymentMethod);
        fd.append("referenceCode", referenceCode);
        fd.append("paymentNote", paymentNote);
        if (proofFile) fd.append("proofFile", proofFile);
      }

      const res = await fetch("/api/teacher-requests", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر إرسال الطلب");
      } else {
        notifySuccess(data.message || "تم إرسال الطلب بنجاح");
        setProofFile(null);
        setReferenceCode("");
        setPaymentNote("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-extrabold text-teal-800 border border-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            {lang === "ar" ? "خطط الاشتراك للأساتذة" : "Teacher Subscription Plans"}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            {lang === "ar" ? "انضم كأستاذ في TutorLink" : "Join TutorLink as a Teacher"}
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            {lang === "ar"
              ? "اختر الخطة المناسبة لك، أرسل إثبات الدفع اليدوي، وسيقوم صاحب المنصة بتفعيل حسابك مباشرة بعد التحقق."
              : "Choose your plan, send your manual payment proof, and the Owner will activate your teacher dashboard."}
          </p>
        </div>

        {/* Free Offer */}
        {offer.active && (
          <div
            id="free-offer"
            className="max-w-4xl mx-auto rounded-3xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 sm:p-8 text-center space-y-4 scroll-mt-24"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1 text-xs font-extrabold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "ar" ? "عرض خاص" : lang === "fr" ? "Offre spéciale" : "Special Offer"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950">
              {lang === "ar"
                ? "انضم كأستاذ مجاناً"
                : lang === "fr"
                  ? "Devenez enseignant gratuitement"
                  : "Join as a Teacher for Free"}
            </h2>
            <p className="text-sm text-emerald-900 max-w-xl mx-auto">
              {lang === "ar"
                ? `تجربة مجانية لمدة ${FREE_OFFER_TRIAL_DAYS} يوم كاملة بدون أي دفع، تبدأ من تاريخ تسجيلك. بعد انتهاء التجربة يختفي ملفك تلقائياً ما لم تشترك.`
                : `Free ${FREE_OFFER_TRIAL_DAYS}-day trial with no payment, starting from your registration date. Your profile hides automatically after the trial unless you subscribe.`}
            </p>
            <button
              type="button"
              onClick={() => choosePlan("FREE")}
              className={`inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold shadow-md transition cursor-pointer ${
                selectedPlan === "FREE"
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              <GraduationCap className="h-5 w-5" />
              {selectedPlan === "FREE"
                ? lang === "ar"
                  ? "العرض المجاني مختار"
                  : "Free Offer Selected"
                : lang === "ar"
                  ? "انضم كأستاذ مجاناً"
                  : "Join as a Teacher for Free"}
            </button>
            <p className="text-xs font-bold text-emerald-800">
              {lang === "ar"
                ? `بداية التجربة: ${new Date(offer.trialStart).toLocaleDateString()} · نهاية التجربة: ${new Date(offer.trialEnd).toLocaleDateString()} · المدة: ${FREE_OFFER_TRIAL_DAYS} يوم`
                : `Trial start: ${new Date(offer.trialStart).toLocaleDateString()} · Trial end: ${new Date(offer.trialEnd).toLocaleDateString()} · ${FREE_OFFER_TRIAL_DAYS} days`}
            </p>
            <p className="text-xs font-bold text-emerald-700">
              {lang === "ar"
                ? `العرض متاح حتى ${FREE_OFFER_END_DATE} · باقي ${offer.daysLeft} يوم`
                : `Offer available until ${FREE_OFFER_END_DATE} · ${offer.daysLeft} days left`}
            </p>
            {selectedPlan === "FREE" && (
              <p className="inline-block rounded-xl bg-amber-100 border border-amber-300 px-4 py-2 text-sm font-extrabold text-amber-900">
                {lang === "ar"
                  ? `باقي ${offer.trialDaysLeft} يوم على نهاية التجربة المجانية`
                  : lang === "fr"
                    ? `${offer.trialDaysLeft} jours restants avant la fin de l'essai gratuit`
                    : `${offer.trialDaysLeft} days left in the free trial`}
              </p>
            )}
          </div>
        )}

        {/* Plans Comparison */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {/* Monthly Plan */}
          <div
            onClick={() => choosePlan("MONTHLY")}
            className={`cursor-pointer rounded-3xl border-2 bg-white p-7 transition ${
              selectedPlan === "MONTHLY"
                ? "border-teal-600 shadow-lg shadow-teal-900/5"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                {lang === "ar" ? "الاشتراك الشهري" : "Monthly Plan"}
              </h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {lang === "ar" ? "شهر واحد" : "1 Month"}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900">${monthlyPrice}</span>
              <span className="text-sm text-slate-500">/ {lang === "ar" ? "شهر" : "month"}</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
              {features.map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                choosePlan("MONTHLY");
              }}
              className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold transition ${
                selectedPlan === "MONTHLY"
                  ? "bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {selectedPlan === "MONTHLY"
                ? lang === "ar"
                  ? "الخطة المختارة"
                  : "Selected"
                : lang === "ar"
                  ? "اختر الاشتراك الشهري"
                  : "Choose Monthly"}
            </button>
          </div>

          {/* Yearly Plan */}
          <div
            onClick={() => choosePlan("YEARLY")}
            className={`relative cursor-pointer rounded-3xl border-2 bg-white p-7 transition ${
              selectedPlan === "YEARLY"
                ? "border-amber-500 shadow-xl shadow-amber-900/10"
                : "border-amber-300 hover:border-amber-400"
            }`}
          >
            <span className="absolute -top-3.5 end-6 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-extrabold text-slate-900 shadow-sm">
              {lang === "ar" ? "الأكثر شيوعاً" : "Most Popular"}
            </span>

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                {lang === "ar" ? "الاشتراك السنوي" : "Yearly Plan"}
              </h2>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                {lang === "ar" ? "12 شهراً" : "12 Months"}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-slate-900">${yearlyPrice}</span>
              <span className="text-sm line-through text-slate-400">${fullYearlyCompare}</span>
              <span className="text-sm text-slate-500">/ {lang === "ar" ? "سنة" : "year"}</span>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              {features.map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                choosePlan("YEARLY");
              }}
              className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold transition ${
                selectedPlan === "YEARLY"
                  ? "bg-amber-400 text-slate-900"
                  : "bg-amber-100 text-amber-900 hover:bg-amber-200"
              }`}
            >
              {selectedPlan === "YEARLY"
                ? lang === "ar"
                  ? "الخطة المختارة"
                  : "Selected"
                : lang === "ar"
                  ? "اختر الاشتراك السنوي"
                  : "Choose Yearly"}
            </button>
          </div>
        </div>

        {/* Manual Payment Instructions & Submission Form */}
        {!selectedPlan ? (
          <div className="max-w-2xl mx-auto rounded-2xl border border-dashed border-teal-300 bg-teal-50/60 p-6 text-center text-sm font-bold text-teal-800">
            {lang === "ar"
              ? "اضغط على الاشتراك الشهري أو السنوي لعرض نموذج إرسال الطلب وإثبات الدفع."
              : "Click the Monthly or Yearly plan to show the request and payment proof form."}
          </div>
        ) : (
        <div id="join-request-form" className="grid grid-cols-1 gap-8 lg:grid-cols-5 max-w-5xl mx-auto scroll-mt-24">
          {/* Instructions */}
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 space-y-5 h-fit">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-teal-700" />
              {selectedPlan === "FREE"
                ? lang === "ar"
                  ? "الانضمام المجاني"
                  : "Free Join"
                : lang === "ar"
                  ? "تعليمات الدفع اليدوي"
                  : "Manual Payment Instructions"}
            </h3>
            {selectedPlan === "FREE" ? (
              <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200 space-y-2 text-sm text-emerald-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  {lang === "ar"
                    ? `باقي ${offer.trialDaysLeft} يوم على نهاية التجربة المجانية`
                    : `${offer.trialDaysLeft} days left in the free trial`}
                </p>
                <p>
                  {lang === "ar"
                    ? `لا حاجة لوصل الدفع. تبدأ تجربتك المجانية (${FREE_OFFER_TRIAL_DAYS} يوم) من تاريخ تسجيلك (${new Date(offer.trialStart).toLocaleDateString()}) وتنتهي في ${new Date(offer.trialEnd).toLocaleDateString()}، ثم يختفي ملفك تلقائياً ما لم تشترك.`
                    : `No payment receipt needed. Your ${FREE_OFFER_TRIAL_DAYS}-day free trial starts on your registration date (${new Date(offer.trialStart).toLocaleDateString()}) and ends on ${new Date(offer.trialEnd).toLocaleDateString()}, then your profile hides automatically unless you subscribe.`}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === "fr"
                  ? settings?.paymentInstructionsFr
                  : lang === "en"
                    ? settings?.paymentInstructionsEn
                    : settings?.paymentInstructionsAr}
              </p>
            )}

            <div className="space-y-3 text-sm">
              {selectedPlan !== "FREE" && (
                <>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                    <p className="text-xs font-bold text-slate-500">BaridiMob (RIP)</p>
                    <p className="font-mono font-bold text-slate-900 mt-0.5" dir="ltr">
                      {settings?.baridiMobRip || "00799999001234567890"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                    <p className="text-xs font-bold text-slate-500">CCP</p>
                    <p className="font-mono font-bold text-slate-900 mt-0.5" dir="ltr">
                      {settings?.ccpAccount || "00799999 0012345678 90"}
                    </p>
                  </div>
                </>
              )}
              <div className="rounded-xl bg-teal-50 p-3 border border-teal-100 space-y-1">
                <p className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {lang === "ar" ? "التواصل مع صاحب المنصة" : "Owner Contact"}
                </p>
                <p className="text-xs font-bold text-slate-800" dir="ltr">
                  {settings?.ownerContactPhone}
                </p>
                <p className="text-xs text-slate-600">{settings?.ownerContactEmail}</p>
              </div>
            </div>

            {myRequests.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h4 className="text-xs font-extrabold text-slate-700">
                  {lang === "ar" ? "حالة طلباتك السابقة" : "Your Requests"}
                </h4>
                {myRequests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {r.isFreeTrial
                          ? lang === "ar"
                            ? `تجربة مجانية (${FREE_OFFER_TRIAL_DAYS} يوم)`
                            : `Free trial (${FREE_OFFER_TRIAL_DAYS} days)`
                          : `${r.planType === "YEARLY" ? (lang === "ar" ? "سنوي" : "Yearly") : lang === "ar" ? "شهري" : "Monthly"} ($${r.amount})`}
                      </p>
                      {r.ownerNote && <p className="text-slate-500 mt-0.5">{r.ownerNote}</p>}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        r.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700"
                          : r.status === "REJECTED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form */}
          <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              {lang === "ar" ? "أرسل طلبك" : "Submit your request"}
            </h3>
            <p className="text-xs text-slate-500 mb-5 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-amber-600" />
              {selectedPlan === "FREE"
                ? lang === "ar"
                  ? `عبّي المعلومات فقط. نفعّل حسابك المجاني (${FREE_OFFER_TRIAL_DAYS} يوم) بعد التحقق.`
                  : `Fill the form only. We activate your free ${FREE_OFFER_TRIAL_DAYS}-day account after verification.`
                : lang === "ar"
                  ? "عبّي المعلومات وارفع إثبات الدفع. نفعّل حسابك بعد التحقق."
                  : "Fill the form and upload your proof. We activate your account after verification."}
            </p>

            {!user ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                <p className="text-sm font-bold text-amber-900">
                  {lang === "ar"
                    ? "يجب تسجيل الدخول بحسابك العادي أولاً لإرسال طلب الانضمام كأستاذ."
                    : "Please sign in or create an account first to submit a teacher request."}
                </p>
                <div className="flex justify-center gap-3">
                  <Link
                    href="/auth/signin"
                    className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white"
                  >
                    {lang === "ar" ? "تسجيل الدخول" : "Sign In"}
                  </Link>
                  <Link
                    href="/auth/signup"
                    className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700"
                  >
                    {lang === "ar" ? "حساب جديد" : "Sign Up"}
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "الاسم الكامل للأستاذ" : "Full Name"}
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "رقم الهاتف" : "Phone"}
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0550 00 00 00"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "الولاية" : "Wilaya"}
                    </label>
                    <select
                      required
                      value={wilayaId}
                      onChange={(e) => {
                        setWilayaId(e.target.value);
                        setCommuneId("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    >
                      <option value="">{lang === "ar" ? "اختر الولاية" : "Select Wilaya"}</option>
                      {wilayas.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.code} - {pickName(w, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "البلدية" : "Commune"}
                    </label>
                    <select
                      required
                      value={communeId}
                      disabled={!wilayaId}
                      onChange={(e) => setCommuneId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:opacity-50"
                    >
                      <option value="">{lang === "ar" ? "اختر البلدية" : "Select Commune"}</option>
                      {communes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {pickName(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === "ar" ? "المواد التي تدرسها *" : "Subjects you teach *"}
                  </label>
                  <select
                    value=""
                    onChange={(e) => addSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="">
                      {lang === "ar" ? "اختر مادة (تقدر تزيد أكثر من واحدة)" : "Choose a subject (you can add more)"}
                    </option>
                    {subjectOptions.map((s) => (
                      <option key={s.id} value={s.id} disabled={subjectIds.includes(s.id)}>
                        {pickName(s, lang)}
                      </option>
                    ))}
                  </select>
                  {selectedSubjects.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedSubjects.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {pickName(s, lang)}
                          <button
                            type="button"
                            onClick={() => setSubjectIds((p) => p.filter((id) => id !== s.id))}
                            className="text-teal-100 hover:text-white"
                            aria-label="remove"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === "ar" ? "المستويات والسنوات الدراسية التي تدرسها *" : "Levels & school years you teach *"}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={pickLevelId}
                      onChange={(e) => setPickLevelId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    >
                      <option value="">
                        {lang === "ar" ? "اختر المستوى التعليمي" : "Select education level"}
                      </option>
                      {levelOptions.map((l) => (
                        <option key={l.id} value={l.id}>
                          {pickName(l, lang)}
                        </option>
                      ))}
                    </select>
                    <select
                      value=""
                      disabled={!pickLevelId}
                      onChange={(e) => addYear(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:opacity-50"
                    >
                      <option value="">
                        {lang === "ar" ? "اختر السنة الدراسية" : "Select school year"}
                      </option>
                      {pickerYears.map((y) => (
                        <option key={y.id} value={y.id} disabled={schoolYearIds.includes(y.id)}>
                          {pickName(y, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedYears.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedYears.map((y) => (
                        <span
                          key={y.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {pickName(y, lang)}
                          <button
                            type="button"
                            onClick={() => setSchoolYearIds((p) => p.filter((id) => id !== y.id))}
                            className="text-slate-300 hover:text-white"
                            aria-label="remove"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                </div>

                {selectedPlan !== "FREE" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "وسيلة الدفع" : "Payment Method"}
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    >
                      <option value="BaridiMob">BaridiMob</option>
                      <option value="CCP">CCP</option>
                      <option value="Hand Delivery / Direct">
                        {lang === "ar" ? "دفع مباشر / أخرى" : "Direct / Other"}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "صورة إثبات الدفع *" : "Payment Proof Image *"}
                    </label>
                    <label
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-slate-50 px-3 py-2.5 text-xs cursor-pointer hover:border-teal-500 ${
                        proofFile ? "border-teal-400 text-teal-800" : "border-slate-300 text-slate-600"
                      }`}
                    >
                      <Upload className="h-4 w-4 text-teal-700 shrink-0" />
                      <span className="truncate">
                        {proofFile
                          ? proofFile.name
                          : lang === "ar"
                            ? "ارفع صورة وصل التحويل (إجباري)"
                            : "Upload receipt image (required)"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        aria-required="true"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) setProofFile(await compressImage(file, 1280));
                        }}
                      />
                    </label>
                    {!proofFile && (
                      <p className="mt-1 text-[11px] font-bold text-rose-600">
                        {lang === "ar" ? "صورة وصل الدفع مطلوبة" : "Receipt image is required"}
                      </p>
                    )}
                  </div>
                </div>
                )}

                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full rounded-xl bg-teal-700 py-3.5 text-sm font-extrabold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
                >
                  {submitting
                    ? "..."
                    : selectedPlan === "FREE"
                      ? lang === "ar"
                        ? `إرسال طلب الانضمام المجاني (${FREE_OFFER_TRIAL_DAYS} يوم)`
                        : `Submit Free Join Request (${FREE_OFFER_TRIAL_DAYS} days)`
                      : lang === "ar"
                        ? `إرسال طلب الاشتراك (${selectedPlan === "YEARLY" ? `$${yearlyPrice}` : `$${monthlyPrice}`})`
                        : `Submit Request (${selectedPlan === "YEARLY" ? `$${yearlyPrice}` : `$${monthlyPrice}`})`}
                </button>
              </form>
            )}
          </div>
        </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
