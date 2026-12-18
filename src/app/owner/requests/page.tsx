"use client";

import { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { CheckCircle2, Eye, XCircle } from "lucide-react";

interface TeacherReqItem {
  id: string;
  planType: string;
  amount: number;
  requestType: string;
  fullName: string;
  phone: string;
  subjectsSummary: string;
  bio: string;
  paymentMethod: string;
  paymentProofUrl?: string | null;
  paymentNote: string;
  isFreeTrial?: boolean;
  ip?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  ownerNote: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
  wilaya?: { nameAr: string } | null;
  commune?: { nameAr: string } | null;
  payment?: { referenceCode: string } | null;
}

export default function OwnerRequestsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [requests, setRequests] = useState<TeacherReqItem[]>([]);
  const [selected, setSelected] = useState<TeacherReqItem | null>(null);
  const [ownerNote, setOwnerNote] = useState("");

  const load = async () => {
    const res = await fetch("/api/owner/requests", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setRequests(data.requests || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (id: string, action: "APPROVE" | "REJECT") => {
    const res = await fetch(`/api/owner/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ownerNote }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyError(data.error || "تعذر تنفيذ العملية");
    } else {
      notifySuccess(data.message || "تمت المعالجة بنجاح");
      setSelected(null);
      setOwnerNote("");
      await load();
      window.dispatchEvent(new Event("tutorlink:requests-changed"));
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "طلبات الانضمام والتجديد (تأكيد الدفع)" : "Pending Teacher Requests"}
        </h1>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-4 text-start">{lang === "ar" ? "المستخدم" : "User"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الاشتراك" : "Plan"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "المبلغ" : "Amount"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "التاريخ" : "Date"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الإثبات" : "Proof"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                <th className="py-3 px-4 text-end">{lang === "ar" ? "الإجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{r.fullName}</p>
                    <p className="text-xs text-slate-500">{r.user.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-bold">
                    {r.isFreeTrial
                      ? lang === "ar"
                        ? "تجربة مجانية"
                        : "Free Trial"
                      : `${r.planType} (${r.requestType === "RENEWAL" ? (lang === "ar" ? "تجديد" : "Renewal") : lang === "ar" ? "جديد" : "New"})`}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-slate-900">${r.amount}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {r.paymentProofUrl ? (
                      <span className="text-teal-700 font-bold">مرفق صورة</span>
                    ) : (
                      <span className="text-slate-400">
                        {r.isFreeTrial ? (lang === "ar" ? "بدون دفع" : "No payment") : r.paymentMethod}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        r.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700"
                          : r.status === "REJECTED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setSelected(r)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {lang === "ar" ? "التفاصيل" : "View Details"}
                      </button>
                      {r.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => handleAction(r.id, "APPROVE")}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {lang === "ar" ? "Activate Teacher" : "Activate Teacher"}
                          </button>
                          <button
                            onClick={() => handleAction(r.id, "REJECT")}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 inline-flex items-center gap-1"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {lang === "ar" ? "رفض" : "Reject"}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-extrabold text-slate-900">
              {lang === "ar" ? "تفاصيل طلب الانضمام" : "Request Details"}
            </h2>
            <div className="space-y-2 text-sm">
              <p><strong>{lang === "ar" ? "الاسم:" : "Name:"}</strong> {selected.fullName}</p>
              <p><strong>{lang === "ar" ? "البريد:" : "Email:"}</strong> {selected.user.email}</p>
              <p><strong>{lang === "ar" ? "الهاتف:" : "Phone:"}</strong> {selected.phone}</p>
              <p><strong>{lang === "ar" ? "الموقع:" : "Location:"}</strong> {selected.wilaya?.nameAr} - {selected.commune?.nameAr}</p>
              <p><strong>{lang === "ar" ? "المواد:" : "Subjects:"}</strong> {selected.subjectsSummary}</p>
              <p><strong>{lang === "ar" ? "الخطة والمبلغ:" : "Plan:"}</strong> {selected.isFreeTrial ? (lang === "ar" ? `تجربة مجانية ${25} يوم ($0)` : `Free 25-day trial ($0)`) : `${selected.planType} ($${selected.amount})`}</p>
              {selected.isFreeTrial && (() => {
                const start = new Date(selected.createdAt);
                const end = new Date(start.getTime() + 25 * 24 * 60 * 60 * 1000);
                const daysLeft = Math.max(0, Math.ceil((end.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
                return (
                  <p>
                    <strong>{lang === "ar" ? "التجربة المجانية:" : "Free trial:"}</strong>{" "}
                    {lang === "ar"
                      ? `من ${start.toLocaleDateString()} إلى ${end.toLocaleDateString()} · باقي ${daysLeft} يوم`
                      : `${start.toLocaleDateString()} to ${end.toLocaleDateString()} · ${daysLeft} days left`}
                  </p>
                );
              })()}
              {selected.ip && (
                <p><strong>{lang === "ar" ? "الـ IP:" : "IP:"}</strong> <span dir="ltr">{selected.ip}</span></p>
              )}
              <p><strong>{lang === "ar" ? "وسيلة الدفع:" : "Method:"}</strong> {selected.paymentMethod} {selected.payment?.referenceCode ? `(${selected.payment.referenceCode})` : ""}</p>
              {selected.paymentNote && <p><strong>{lang === "ar" ? "ملاحظة الدفع:" : "Note:"}</strong> {selected.paymentNote}</p>}
              {selected.paymentProofUrl && (
                <div className="pt-2">
                  <p className="text-xs font-bold text-slate-500 mb-1">إثبات الدفع:</p>
                  <img
                    src={selected.paymentProofUrl}
                    alt="Payment proof"
                    className="max-h-64 rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}
            </div>

            {selected.status === "PENDING" && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <input
                  value={ownerNote}
                  onChange={(e) => setOwnerNote(e.target.value)}
                  placeholder={lang === "ar" ? "ملاحظة الأونر (اختياري)..." : "Owner note..."}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleAction(selected.id, "APPROVE")}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    Activate Teacher (Approve)
                  </button>
                  <button
                    onClick={() => handleAction(selected.id, "REJECT")}
                    className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={() => setSelected(null)}
              className="w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600"
            >
              {lang === "ar" ? "إغلاق" : "Close"}
            </button>
          </div>
        </div>
      )}
    </OwnerShell>
  );
}
