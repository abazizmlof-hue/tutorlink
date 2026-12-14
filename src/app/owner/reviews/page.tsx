"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { Star, Trash2 } from "lucide-react";

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  isHidden: boolean;
  createdAt: string;
  teacher: { fullName: string };
  student: { id: string; name: string; email: string; canReview: boolean };
}

interface ReportItem {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  reporter: { name: string };
  review: {
    id: string;
    comment: string;
    rating: number;
    teacher: { fullName: string };
    student: { name: string };
  };
}

export default function OwnerReviewsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);

  const load = async () => {
    const res = await fetch("/api/owner/reviews", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      setReports(data.reports || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleHide = async (reviewId: string) => {
    const res = await fetch("/api/owner/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TOGGLE_HIDE", reviewId }),
    });
    if (res.ok) {
      notifySuccess("تم التحديث");
      await load();
    }
  };

  const resolveReport = async (
    reportId: string,
    options: { status: "RESOLVED" | "DISMISSED"; hideReview?: boolean; banReviewer?: boolean }
  ) => {
    const res = await fetch("/api/owner/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "RESOLVE_REPORT", reportId, ...options }),
    });
    if (res.ok) {
      notifySuccess("تمت معالجة البلاغ");
      await load();
    } else {
      notifyError("خطأ");
    }
  };

  const deleteReview = async (reviewId: string) => {
    if (!window.confirm("حذف هذا التعليق نهائياً؟")) return;
    const res = await fetch(`/api/owner/reviews?reviewId=${reviewId}`, { method: "DELETE" });
    if (res.ok) {
      notifySuccess("تم الحذف");
      await load();
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "إدارة التقييمات والبلاغات" : "Reviews & Reports"}
        </h1>

        {/* Reports */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === "ar" ? "البلاغات الواردة" : "Abuse Reports"} ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد بلاغات.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div key={rep.id} className="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">
                      المُبلّغ: {rep.reporter.name} • الأستاذ: {rep.review.teacher.fullName}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-800">
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs text-rose-700 font-bold">السبب: {rep.reason}</p>
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3">
                    &ldquo;{rep.review.comment}&rdquo; — ({rep.review.student.name})
                  </p>
                  {rep.status === "PENDING" && (
                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      <button
                        onClick={() => resolveReport(rep.id, { status: "RESOLVED", hideReview: true })}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white"
                      >
                        إخفاء التقييم وإغلاق البلاغ
                      </button>
                      <button
                        onClick={() =>
                          resolveReport(rep.id, {
                            status: "RESOLVED",
                            hideReview: true,
                            banReviewer: true,
                          })
                        }
                        className="rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white"
                      >
                        إخفاء + منع التقييم للمخالف
                      </button>
                      <button
                        onClick={() => resolveReport(rep.id, { status: "DISMISSED" })}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold text-slate-700"
                      >
                        رفض البلاغ
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All Reviews */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === "ar" ? "جميع التقييمات" : "All Reviews"} ({reviews.length})
          </h2>
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  rev.isHidden ? "border-rose-200 bg-rose-50/40" : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-extrabold text-slate-900">{rev.student.name}</span>
                    <span className="text-slate-400">→ {rev.teacher.fullName}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      {rev.rating}
                    </span>
                    {rev.isHidden && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        مخفي
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">{rev.comment}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <button
                    onClick={() => toggleHide(rev.id)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700"
                  >
                    {rev.isHidden ? "إظهار" : "إخفاء"}
                  </button>
                  <button
                    onClick={() => deleteReview(rev.id)}
                    className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
