"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Flag,
  GraduationCap,
  Users,
  XCircle,
} from "lucide-react";

interface OverviewData {
  stats: {
    totalTeachers: number;
    activeTeachers: number;
    expiredTeachers: number;
    pendingRequestsCount: number;
    normalUsersCount: number;
    totalSubscriptions: number;
    totalRevenue: number;
    monthlyCount: number;
    yearlyCount: number;
    pendingReportsCount: number;
  };
  recentRequests: Array<{
    id: string;
    fullName: string;
    planType: string;
    amount: number;
    createdAt: string;
    user: { email: string };
  }>;
  notifications: Array<{
    id: string;
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    link: string;
    isRead: boolean;
  }>;
}

export default function OwnerOverviewPage() {
  const { lang } = useApp();
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/owner/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  const s = data?.stats;

  const cards = [
    { labelAr: "إجمالي الأساتذة", labelEn: "Total Teachers", val: s?.totalTeachers ?? 0, icon: GraduationCap, color: "text-teal-700" },
    { labelAr: "الأساتذة النشطون", labelEn: "Active Teachers", val: s?.activeTeachers ?? 0, icon: CheckCircle2, color: "text-emerald-600" },
    { labelAr: "اشتراكات منتهية", labelEn: "Expired Teachers", val: s?.expiredTeachers ?? 0, icon: XCircle, color: "text-rose-600" },
    { labelAr: "طلبات الانضمام الجديدة", labelEn: "Pending Requests", val: s?.pendingRequestsCount ?? 0, icon: Clock, color: "text-amber-600" },
    { labelAr: "المستخدمون العاديون", labelEn: "Normal Users", val: s?.normalUsersCount ?? 0, icon: Users, color: "text-indigo-600" },
    { labelAr: "إجمالي الاشتراكات", labelEn: "Total Subscriptions", val: s?.totalSubscriptions ?? 0, icon: CreditCard, color: "text-slate-700" },
    { labelAr: "إجمالي الإيرادات", labelEn: "Total Revenue", val: `$${s?.totalRevenue ?? 0}`, icon: DollarSign, color: "text-emerald-700" },
    { labelAr: "بلاغات التقييمات", labelEn: "Pending Reports", val: s?.pendingReportsCount ?? 0, icon: Flag, color: "text-rose-600" },
  ];

  return (
    <OwnerShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {lang === "ar" ? "نظرة عامة على المنصة" : "Platform Overview"}
          </h1>
          <div className="flex gap-2 text-xs font-bold">
            <span className="rounded-xl bg-white border border-slate-200 px-3 py-2">
              {lang === "ar" ? `اشتراكات شهرية: ${s?.monthlyCount ?? 0}` : `Monthly: ${s?.monthlyCount ?? 0}`}
            </span>
            <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
              {lang === "ar" ? `اشتراكات سنوية: ${s?.yearlyCount ?? 0}` : `Yearly: ${s?.yearlyCount ?? 0}`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c, idx) => {
            const Icon = c.icon;
            return (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>{lang === "ar" ? c.labelAr : c.labelEn}</span>
                  <Icon className={`h-4 w-4 ${c.color}`} />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">{c.val}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Pending Requests */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-slate-900">
                {lang === "ar" ? "أحدث طلبات الانضمام المعلقة" : "Latest Pending Requests"}
              </h2>
              <Link href="/owner/requests" className="text-xs font-bold text-teal-700 hover:underline">
                {lang === "ar" ? "إدارة الطلبات" : "Manage all"}
              </Link>
            </div>
            {!data?.recentRequests.length ? (
              <p className="text-sm text-slate-500">
                {lang === "ar" ? "لا توجد طلبات معلقة حالياً." : "No pending requests."}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentRequests.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-bold text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-500">{r.user.email}</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                      {r.planType} • ${r.amount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Owner Notifications */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-extrabold text-slate-900">
              {lang === "ar" ? "أحدث إشعارات الإدارة" : "Owner Notifications"}
            </h2>
            {!data?.notifications.length ? (
              <p className="text-sm text-slate-500">لا توجد إشعارات.</p>
            ) : (
              <div className="space-y-2.5">
                {data.notifications.slice(0, 6).map((n) => (
                  <Link
                    key={n.id}
                    href={n.link || "#"}
                    className="block rounded-xl border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100 transition"
                  >
                    <p className="text-xs font-extrabold text-slate-900">
                      {lang === "ar" ? n.titleAr : n.titleEn}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {lang === "ar" ? n.bodyAr : n.bodyEn}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
