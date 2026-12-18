"use client";

import React, { useEffect, useState } from "react";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { SUB_STATUS_LABELS } from "@/lib/i18n";
import { Upload } from "lucide-react";
import { compressImage } from "@/lib/image-compress";

interface SubData {
  subscriptionSummary: {
    hasActive: boolean;
    status: string;
    daysRemaining: number;
    subscription: {
      id: string;
      planType: string;
      price: number;
      startDate: string;
      endDate: string;
      status: string;
    } | null;
    trial?: {
      startDate: string;
      endDate: string;
      daysRemaining: number;
      active: boolean;
    } | null;
  };
  subscriptions: Array<{
    id: string;
    planType: string;
    price: number;
    startDate: string;
    endDate: string;
    status: string;
  }>;
  pendingRequests: Array<{ id: string; planType: string; amount: number; createdAt: string }>;
}

export default function TeacherSubscriptionPage() {
  const { lang, user, notifySuccess, notifyError } = useApp();
  const [data, setData] = useState<SubData | null>(null);
  const [planType, setPlanType] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [paymentMethod, setPaymentMethod] = useState("BaridiMob");
  const [referenceCode, setReferenceCode] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const res = await fetch("/api/teacher/subscription", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const handleRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile) {
      notifyError(
        lang === "ar"
          ? "صورة إثبات الدفع إجبارية. يرجى رفع صورة وصل الدفع."
          : lang === "fr"
            ? "L'image de preuve de paiement est obligatoire."
            : "Payment proof image is required."
      );
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("planType", planType);
      fd.append("requestType", "RENEWAL");
      fd.append("fullName", user?.teacherProfile?.fullName || user?.name || "");
      fd.append("paymentMethod", paymentMethod);
      fd.append("referenceCode", referenceCode);
      fd.append("proofFile", proofFile);

      const res = await fetch("/api/teacher-requests", { method: "POST", body: fd });
      const resData = await res.json();
      if (!res.ok) {
        notifyError(resData.error || "تعذر إرسال طلب التجديد");
      } else {
        notifySuccess(resData.message || "تم إرسال طلب التجديد بنجاح");
        setProofFile(null);
        setReferenceCode("");
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sub = data?.subscriptionSummary.subscription;
  const hasActive = data?.subscriptionSummary.hasActive ?? true;

  return (
    <TeacherShell hasActiveSubscription={hasActive}>
      <div className="space-y-6">
        {/* Current Subscription */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            {lang === "ar" ? "معلومات الاشتراك الحالي" : "Current Subscription"}
          </h1>

          {sub ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "النوع" : "Plan"}</p>
                <p className="font-bold mt-1">{sub.planType}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "السعر" : "Price"}</p>
                <p className="font-bold mt-1">${sub.price}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "تاريخ البداية" : "Start"}</p>
                <p className="font-bold mt-1">{new Date(sub.startDate).toLocaleDateString()}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "تاريخ الانتهاء" : "End"}</p>
                <p className="font-bold mt-1">{new Date(sub.endDate).toLocaleDateString()}</p>
              </div>
              <div className="rounded-xl bg-teal-50 p-3">
                <p className="text-xs text-teal-700">{lang === "ar" ? "الحالة / المتبقي" : "Status"}</p>
                <p className="font-extrabold text-teal-900 mt-1">
                  {SUB_STATUS_LABELS[data?.subscriptionSummary.status || "NONE"]?.[lang]} ({data?.subscriptionSummary.daysRemaining}d)
                </p>
              </div>
            </div>
          ) : data?.subscriptionSummary.trial ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">{lang === "ar" ? "النوع" : "Plan"}</p>
                <p className="font-bold mt-1">{lang === "ar" ? "تجربة مجانية" : "Free trial"}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "تاريخ البداية" : "Start"}</p>
                <p className="font-bold mt-1">{new Date(data.subscriptionSummary.trial.startDate).toLocaleDateString()}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{lang === "ar" ? "تاريخ الانتهاء" : "End"}</p>
                <p className="font-bold mt-1">{new Date(data.subscriptionSummary.trial.endDate).toLocaleDateString()}</p>
              </div>
              <div className="rounded-xl bg-teal-50 p-3">
                <p className="text-xs text-teal-700">{lang === "ar" ? "الأيام المتبقية" : "Days left"}</p>
                <p className="font-extrabold text-teal-900 mt-1">{data.subscriptionSummary.trial.daysRemaining}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">لا يوجد اشتراك حالي.</p>
          )}
        </div>

        {/* Renewal Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === "ar" ? "طلب تجديد الاشتراك" : "Request Subscription Renewal"}
          </h2>

          {data?.pendingRequests.length ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm font-bold text-amber-900">
              {lang === "ar"
                ? "لديك طلب تجديد قيد المراجعة حالياً من طرف الأونر."
                : "You already have a pending renewal request."}
            </div>
          ) : (
            <form onSubmit={handleRenew} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "نوع التجديد" : "Plan"}
                </label>
                <select
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value as "MONTHLY" | "YEARLY")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                >
                  <option value="MONTHLY">Monthly ($14.99)</option>
                  <option value="YEARLY">Yearly ($169.88)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "وسيلة الدفع" : "Method"}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                >
                  <option value="BaridiMob">BaridiMob</option>
                  <option value="CCP">CCP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "المرجع" : "Reference"}
                </label>
                <input
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "إثبات الدفع *" : "Proof Image *"}
                </label>
                <label
                  className={`flex items-center gap-2 rounded-xl border border-dashed bg-slate-50 px-3 py-2.5 text-xs cursor-pointer ${
                    proofFile ? "border-teal-400 text-teal-800" : "border-slate-300"
                  }`}
                >
                  <Upload className="h-4 w-4 text-teal-700" />
                  <span className="truncate">
                    {proofFile ? proofFile.name : lang === "ar" ? "ارفع صورة وصل الدفع (إجباري)" : "Upload receipt (required)"}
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
              <div className="sm:col-span-2">
                <button
                  disabled={submitting}
                  type="submit"
                  className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                >
                  {submitting ? "..." : lang === "ar" ? "إرسال طلب التجديد" : "Submit Renewal"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">
            {lang === "ar" ? "سجل الاشتراكات" : "Subscription History"}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 text-start">Plan</th>
                  <th className="py-2 text-start">Price</th>
                  <th className="py-2 text-start">Start</th>
                  <th className="py-2 text-start">End</th>
                  <th className="py-2 text-start">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.subscriptions || []).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 font-bold">{s.planType}</td>
                    <td className="py-2.5">${s.price}</td>
                    <td className="py-2.5">{new Date(s.startDate).toLocaleDateString()}</td>
                    <td className="py-2.5">{new Date(s.endDate).toLocaleDateString()}</td>
                    <td className="py-2.5 font-bold">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
}
