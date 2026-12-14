"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";

interface PaymentItem {
  id: string;
  amount: number;
  planType: string;
  paymentMethod: string;
  proofUrl?: string | null;
  referenceCode: string;
  status: string;
  paidAt: string;
  user: { name: string; email: string };
  teacher?: { fullName: string } | null;
}

export default function OwnerPaymentsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/owner/payments", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setPayments(data.payments || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/owner/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم تحديث حالة الدفع" : "Payment updated");
      await load();
    } else {
      notifyError("تعذر التحديث");
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "إدارة المدفوعات" : "Payments Management"}
        </h1>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الأستاذ / المستخدم" : "User"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "المبلغ" : "Amount"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الخطة" : "Plan"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "التاريخ" : "Date"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الوسيلة / الإثبات" : "Method / Proof"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                <th className="py-3 px-4 text-end">{lang === "ar" ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{p.teacher?.fullName || p.user.name}</p>
                    <p className="text-xs text-slate-500">{p.user.email}</p>
                  </td>
                  <td className="py-3 px-4 font-extrabold">${p.amount}</td>
                  <td className="py-3 px-4 text-xs font-bold">{p.planType}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {new Date(p.paidAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span>{p.paymentMethod}</span>
                    {p.referenceCode && <span className="text-slate-400"> ({p.referenceCode})</span>}
                    {p.proofUrl && (
                      <button
                        onClick={() => setPreviewUrl(p.proofUrl!)}
                        className="block text-teal-700 font-bold hover:underline mt-0.5"
                      >
                        {lang === "ar" ? "عرض الوصل" : "View Proof"}
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.status === "VERIFIED"
                          ? "bg-emerald-50 text-emerald-700"
                          : p.status === "REJECTED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end text-xs">
                    {p.status === "PENDING" && (
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => updateStatus(p.id, "VERIFIED")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                        >
                          Verify
                        </button>
                        <button
                          onClick={() => updateStatus(p.id, "REJECTED")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {previewUrl && (
        <div
          onClick={() => setPreviewUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
        >
          <img src={previewUrl} alt="Proof" className="max-h-[85vh] rounded-2xl bg-white p-2" />
        </div>
      )}
    </OwnerShell>
  );
}
