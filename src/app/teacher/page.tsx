"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { SUB_STATUS_LABELS } from "@/lib/i18n";
import { CalendarDays, CreditCard, Eye, MessageSquare, Star } from "lucide-react";

interface DashboardResponse {
  subscriptionSummary: {
    hasActive: boolean;
    status: string;
    daysRemaining: number;
    subscription: {
      planType: string;
      endDate: string;
    } | null;
    trial?: {
      startDate: string;
      endDate: string;
      daysRemaining: number;
      active: boolean;
    } | null;
  };
  stats: {
    profileViews: number;
    inquiriesCount: number;
    newInquiriesCount: number;
    averageRating: number;
    totalReviews: number;
    scheduleSlotsCount: number;
  };
  recentInquiries: Array<{
    id: string;
    senderName: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
}

export default function TeacherOverviewPage() {
  const { lang } = useApp();
  const [data, setData] = useState<DashboardResponse | null>(null);

  useEffect(() => {
    fetch("/api/teacher/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  const hasActive = data?.subscriptionSummary?.hasActive ?? true;

  return (
    <TeacherShell hasActiveSubscription={hasActive}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {lang === "ar" ? "ملخص حساب الأستاذ" : "Teacher Overview"}
          </h1>
          <Link
            href="/teacher/schedule"
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
          >
            {lang === "ar" ? "إدارة جدول الحصص" : "Manage Schedule"}
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
              <span>{lang === "ar" ? "حالة الاشتراك" : "Subscription"}</span>
              <CreditCard className="h-4 w-4 text-teal-700" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-slate-900">
              {SUB_STATUS_LABELS[data?.subscriptionSummary.status || "NONE"]?.[lang]}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {data?.subscriptionSummary.status === "TRIAL" && data.subscriptionSummary.trial
                ? `${lang === "ar" ? "من" : "From"} ${new Date(data.subscriptionSummary.trial.startDate).toLocaleDateString()} ${lang === "ar" ? "إلى" : "to"} ${new Date(data.subscriptionSummary.trial.endDate).toLocaleDateString()} • ${data.subscriptionSummary.trial.daysRemaining} ${lang === "ar" ? "يوم متبقي" : "days left"}`
                : data?.subscriptionSummary.subscription
                  ? `${data.subscriptionSummary.subscription.planType === "YEARLY" ? (lang === "ar" ? "سنوي" : "Yearly") : lang === "ar" ? "شهري" : "Monthly"} • ${data.subscriptionSummary.daysRemaining} ${lang === "ar" ? "يوم متبقي" : "days left"}`
                  : "-"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
              <span>{lang === "ar" ? "زيارات الملف الشخصي" : "Profile Views"}</span>
              <Eye className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data?.stats.profileViews ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {data?.stats.scheduleSlotsCount ?? 0} {lang === "ar" ? "حصة في الجدول" : "schedule slots"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
              <span>{lang === "ar" ? "تقديمات التلاميذ" : "Requests"}</span>
              <MessageSquare className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data?.stats.inquiriesCount ?? 0}
            </p>
            <p className="mt-1 text-xs text-emerald-700 font-bold">
              {data?.stats.newInquiriesCount ?? 0} {lang === "ar" ? "تقديم جديد" : "new"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
              <span>{lang === "ar" ? "متوسط التقييم" : "Average Rating"}</span>
              {(data?.stats.totalReviews ?? 0) > 0 && <Star className="h-4 w-4 text-amber-500" />}
            </div>
            {(data?.stats.totalReviews ?? 0) > 0 ? (
              <>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {data?.stats.averageRating.toFixed(1)} / 5
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {data?.stats.totalReviews} {lang === "ar" ? "تقييم" : "reviews"}
                </p>
              </>
            ) : (
              <p className="mt-2 text-lg font-extrabold text-slate-400">
                {lang === "ar" ? "بلا تقييم" : "No reviews"}
              </p>
            )}
          </div>
        </div>

        {/* Recent Inquiries */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-teal-700" />
              {lang === "ar" ? "أحدث التقديمات" : "Recent Requests"}
            </h2>
            <Link href="/teacher/inquiries" className="text-xs font-bold text-teal-700 hover:underline">
              {lang === "ar" ? "عرض الكل" : "View all"}
            </Link>
          </div>

          {!data?.recentInquiries.length ? (
            <p className="text-sm text-slate-500">
              {lang === "ar" ? "لا توجد تقديمات واردة بعد." : "No requests yet."}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentInquiries.map((inq) => (
                <div key={inq.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{inq.senderName}</p>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{inq.message}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                    {inq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </TeacherShell>
  );
}
