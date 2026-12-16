"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { SUB_STATUS_LABELS } from "@/lib/i18n";
import { SetDaysControl } from "@/components/SetDaysControl";

interface SubRow {
  id: string;
  planType: "MONTHLY" | "YEARLY";
  price: number;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: string;
  teacher: {
    id: string;
    fullName: string;
    user: { email: string };
  };
}

export default function OwnerSubscriptionsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [subscriptions, setSubscriptions] = useState<SubRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/owner/subscriptions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSubscriptions(data.subscriptions || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/owner/subscriptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      notifySuccess(data.message || "تم التحديث");
      await load();
    } else {
      notifyError(data.error || "تعذر التحديث");
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "إدارة الاشتراكات" : "Subscriptions Management"}
        </h1>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الأستاذ" : "Teacher"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "النوع / السعر" : "Plan / Price"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "البداية - النهاية" : "Dates"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "المتبقي" : "Remaining"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                <th className="py-3 px-4 text-end">{lang === "ar" ? "التحكم" : "Controls"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscriptions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{s.teacher.fullName}</p>
                    <p className="text-xs text-slate-500">{s.teacher.user.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-bold">
                    {s.planType} • ${s.price}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {new Date(s.startDate).toLocaleDateString()} → {new Date(s.endDate).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs font-bold text-teal-700">
                    {s.daysRemaining} {lang === "ar" ? "يوم" : "days"}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        s.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700"
                          : s.status === "EXPIRED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {SUB_STATUS_LABELS[s.status]?.[lang] || s.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1 text-[11px] font-bold">
                        <SetDaysControl
                          days={s.daysRemaining}
                          lang={lang}
                          onSet={(days) => act(s.id, { action: "SET_DAYS", days })}
                        />
                        <button
                          onClick={() => act(s.id, { action: "RENEW", planType: s.planType })}
                          className="rounded-lg bg-teal-700 px-2.5 py-1 text-white hover:bg-teal-800"
                        >
                          {lang === "ar" ? "تجديد" : "Renew"}
                        </button>
                        <button
                          onClick={() => act(s.id, { action: "EXTEND", days: 15 })}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                        >
                          +15d
                        </button>
                        <button
                          onClick={() => act(s.id, { action: "REDUCE_DAYS", days: 15 })}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                        >
                          -15d
                        </button>
                        <button
                          onClick={() =>
                            act(s.id, {
                              action: "CHANGE_PLAN",
                              planType: s.planType === "MONTHLY" ? "YEARLY" : "MONTHLY",
                            })
                          }
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                        >
                          {s.planType === "MONTHLY" ? "→ Yearly" : "→ Monthly"}
                        </button>
                        {s.status === "ACTIVE" ? (
                          <button
                            onClick={() => act(s.id, { action: "SUSPEND" })}
                            className="rounded-lg bg-rose-50 text-rose-700 px-2 py-1 hover:bg-rose-100"
                          >
                            {lang === "ar" ? "إيقاف" : "Suspend"}
                          </button>
                        ) : (
                          <button
                            onClick={() => act(s.id, { action: "ACTIVATE" })}
                            className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-1 hover:bg-emerald-100"
                          >
                            {lang === "ar" ? "تفعيل" : "Activate"}
                          </button>
                        )}
                      </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </OwnerShell>
  );
}
