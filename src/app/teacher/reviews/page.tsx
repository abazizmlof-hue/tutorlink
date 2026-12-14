"use client";

import React, { useEffect, useState } from "react";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { Flag, Star } from "lucide-react";

interface TeacherReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  student: { name: string };
}

export default function TeacherReviewsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [reviews, setReviews] = useState<TeacherReview[]>([]);
  const [hasActive, setHasActive] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/subscription", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setReviews(d.reviews || []);
          setHasActive(d.subscriptionSummary?.hasActive ?? true);
        }
      });
  }, []);

  const reportReview = async (reviewId: string) => {
    const reason = window.prompt(
      lang === "ar" ? "اذكر سبب الإبلاغ عن هذا التعليق:" : "Reason for reporting:"
    );
    if (!reason || reason.trim().length < 5) return;
    const res = await fetch(`/api/reviews/${reviewId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم إرسال البلاغ للأونر" : "Report submitted");
    } else {
      notifyError("تعذر إرسال البلاغ");
    }
  };

  return (
    <TeacherShell hasActiveSubscription={hasActive}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900">
          {lang === "ar" ? "تقييمات التلاميذ" : "Student Reviews"}
        </h1>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">
            {lang === "ar" ? "لا توجد تقييمات حتى الآن." : "No reviews yet."}
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{rev.student.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-4 w-4 fill-amber-400" />
                      {rev.rating} / 5
                    </span>
                    <button
                      onClick={() => reportReview(rev.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title={lang === "ar" ? "إبلاغ" : "Report"}
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherShell>
  );
}
