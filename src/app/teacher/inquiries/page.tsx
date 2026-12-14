"use client";

import React, { useEffect, useState } from "react";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { pickName } from "@/lib/i18n";

interface InquiryItem {
  id: string;
  senderName: string;
  senderPhone: string;
  shareContactConsent: boolean;
  message: string;
  status: string;
  teacherReply: string;
  createdAt: string;
  subject?: { nameAr: string; nameFr: string; nameEn: string } | null;
  schoolYear?: { nameAr: string; nameFr: string; nameEn: string } | null;
}

export default function TeacherInquiriesPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await fetch("/api/teacher/inquiries", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setInquiries(data.inquiries || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateInquiry = async (id: string, status: string, teacherReply?: string) => {
    const res = await fetch(`/api/teacher/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, teacherReply }),
    });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم تحديث التقديم" : "Request updated");
      await load();
    } else {
      notifyError("تعذر التحديث");
    }
  };

  return (
    <TeacherShell>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <h1 className="text-xl font-extrabold text-slate-900">
          {lang === "ar" ? "تقديمات التلاميذ والأولياء" : "Student Requests"}
        </h1>

        {inquiries.length === 0 ? (
          <p className="text-sm text-slate-500">
            {lang === "ar" ? "لا توجد تقديمات بعد." : "No requests yet."}
          </p>
        ) : (
          <div className="space-y-4">
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-slate-900">{inq.senderName}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(inq.createdAt).toLocaleDateString()}
                      {inq.subject ? ` • ${pickName(inq.subject, lang)}` : ""}
                      {inq.schoolYear ? ` • ${pickName(inq.schoolYear, lang)}` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                    {inq.status}
                  </span>
                </div>

                <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3">{inq.message}</p>

                {inq.shareContactConsent ? (
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    {inq.senderPhone && <span>📞 {inq.senderPhone}</span>}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700">
                    {lang === "ar"
                      ? "لم يوافق المرسل على مشاركة بيانات التواصل المباشر."
                      : "Sender did not consent to sharing direct contact info."}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    value={replies[inq.id] ?? inq.teacherReply ?? ""}
                    onChange={(e) => setReplies((p) => ({ ...p, [inq.id]: e.target.value }))}
                    placeholder={lang === "ar" ? "أضف ملاحظة أو رد..." : "Reply note..."}
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <button
                    onClick={() => updateInquiry(inq.id, "REPLIED", replies[inq.id] ?? inq.teacherReply)}
                    className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    {lang === "ar" ? "حفظ الرد" : "Save Reply"}
                  </button>
                  <button
                    onClick={() => updateInquiry(inq.id, "READ")}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    {lang === "ar" ? "تمت القراءة" : "Mark Read"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherShell>
  );
}
