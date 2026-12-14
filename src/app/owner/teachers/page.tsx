"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { MetaWilaya } from "@/components/SearchBar";
import { pickName } from "@/lib/i18n";
import { Plus, Search, Trash2, Star, ShieldOff, ShieldCheck } from "lucide-react";

interface OwnerTeacher {
  id: string;
  fullName: string;
  phone: string;
  isFeatured: boolean;
  isSearchVisible: boolean;
  averageRating: number;
  user: { id: string; email: string; status: string };
  wilaya?: { nameAr: string } | null;
  commune?: { nameAr: string } | null;
  subscriptions: Array<{ status: string; planType: string; endDate: string }>;
}

export default function OwnerTeachersPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [teachers, setTeachers] = useState<OwnerTeacher[]>([]);
  const [wilayas, setWilayas] = useState<MetaWilaya[]>([]);
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayaId, setWilayaId] = useState("");
  const [planType, setPlanType] = useState<"MONTHLY" | "YEARLY">("MONTHLY");

  const load = async (query = "") => {
    const res = await fetch(`/api/owner/teachers?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTeachers(data.teachers || []);
    }
  };

  useEffect(() => {
    load();
    fetch("/api/meta")
      .then((r) => r.json())
      .then((m) => setWilayas(m.wilayas || []));
  }, []);

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/owner/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, wilayaId: wilayaId || null, planType, activateNow: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyError(data.error || "تعذر إضافة الأستاذ");
    } else {
      notifySuccess(data.message || "تمت الإضافة");
      setShowAdd(false);
      setFullName("");
      setEmail("");
      setPhone("");
      await load(q);
    }
  };

  const patchTeacher = async (id: string, action: string) => {
    const res = await fetch(`/api/owner/teachers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (res.ok) {
      notifySuccess(data.message || "تم التحديث");
      await load(q);
    } else {
      notifyError(data.error || "خطأ");
    }
  };

  const deleteTeacher = async (id: string) => {
    if (!window.confirm(lang === "ar" ? "هل أنت متأكد من حذف حساب الأستاذ؟" : "Delete teacher?")) return;
    const res = await fetch(`/api/owner/teachers/${id}`, { method: "DELETE" });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم الحذف بنجاح" : "Deleted");
      await load(q);
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {lang === "ar" ? "إدارة الأساتذة" : "Teachers Management"}
          </h1>
          <button
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            {lang === "ar" ? "إضافة أستاذ يدوياً" : "Add Teacher"}
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleAddTeacher} className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === "ar" ? "الاسم الكامل" : "Full Name"}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0550..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={wilayaId}
              onChange={(e) => setWilayaId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">{lang === "ar" ? "الولاية" : "Wilaya"}</option>
              {wilayas.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} - {pickName(w, lang)}
                </option>
              ))}
            </select>
            <select
              value={planType}
              onChange={(e) => setPlanType(e.target.value as "MONTHLY" | "YEARLY")}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="MONTHLY">Monthly ($14.99)</option>
              <option value="YEARLY">Yearly ($169.88)</option>
            </select>
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
              {lang === "ar" ? "حفظ وتفعيل" : "Create & Activate"}
            </button>
          </form>
        )}

        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute top-3 start-3" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                load(e.target.value);
              }}
              placeholder={lang === "ar" ? "ابحث بالاسم أو البريد..." : "Search by name or email..."}
              className="w-full rounded-xl border border-slate-200 bg-white ps-9 pe-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الأستاذ" : "Teacher"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الموقع" : "Location"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الاشتراك" : "Subscription"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الظهور" : "Visibility"}</th>
                <th className="py-3 px-4 text-end">{lang === "ar" ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.map((t) => {
                const sub = t.subscriptions[0];
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <Link href={`/teachers/${t.id}`} className="font-bold text-slate-900 hover:text-teal-700">
                        {t.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">{t.user.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {t.wilaya?.nameAr || "-"} {t.commune ? `- ${t.commune.nameAr}` : ""}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold">
                      {sub ? `${sub.planType} (${sub.status})` : "NONE"}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          t.isSearchVisible ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {t.isSearchVisible ? (lang === "ar" ? "ظاهر" : "Visible") : lang === "ar" ? "مخفي" : "Hidden"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => patchTeacher(t.id, "TOGGLE_FEATURED")}
                          className={`rounded-lg border px-2 py-1 text-xs font-bold ${
                            t.isFeatured ? "bg-amber-50 border-amber-300 text-amber-800" : "border-slate-200 text-slate-500"
                          }`}
                          title="Featured"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                        {t.user.status === "ACTIVE" ? (
                          <button
                            onClick={() => patchTeacher(t.id, "SUSPEND")}
                            className="rounded-lg border border-rose-200 px-2 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50"
                            title="Suspend"
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => patchTeacher(t.id, "REACTIVATE")}
                            className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            title="Reactivate"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteTeacher(t.id)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </OwnerShell>
  );
}
