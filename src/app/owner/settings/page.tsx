"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { Plus, Save } from "lucide-react";

interface SettingsPayload {
  siteName: string;
  siteTaglineAr: string;
  monthlyPrice: number;
  yearlyPrice: number;
  paymentInstructionsAr: string;
  ownerContactPhone: string;
  ownerContactWhatsApp: string;
  ownerContactEmail: string;
  ccpAccount: string;
  baridiMobRip: string;
  notifyOnNewUser: boolean;
  notifyOnNewRequest: boolean;
  notifyOnExpirySoon: boolean;
}

interface SubjectRow {
  id: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  isActive: boolean;
}

interface LevelRow {
  id: string;
  nameAr: string;
  schoolYears: Array<{ id: string; nameAr: string }>;
}

interface WilayaRow {
  id: string;
  code: string;
  nameAr: string;
  communes: Array<{ id: string; nameAr: string }>;
}

export default function OwnerSettingsPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [levels, setLevels] = useState<LevelRow[]>([]);
  const [wilayas, setWilayas] = useState<WilayaRow[]>([]);

  const [newSubAr, setNewSubAr] = useState("");
  const [newSubFr, setNewSubFr] = useState("");
  const [newSubEn, setNewSubEn] = useState("");

  const [targetLevelId, setTargetLevelId] = useState("");
  const [newYearAr, setNewYearAr] = useState("");

  const [targetWilayaId, setTargetWilayaId] = useState("");
  const [newCommuneAr, setNewCommuneAr] = useState("");

  const load = async () => {
    const res = await fetch("/api/owner/settings", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      setSubjects(data.subjects || []);
      setLevels(data.levels || []);
      setWilayas(data.wilayas || []);
      if (!targetLevelId && data.levels?.[0]) setTargetLevelId(data.levels[0].id);
      if (!targetWilayaId && data.wilayas?.[15]) setTargetWilayaId(data.wilayas[15].id);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/owner/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const d = await res.json();
    if (res.ok) notifySuccess(d.message || "تم الحفظ");
    else notifyError("تعذر الحفظ");
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/owner/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ADD_SUBJECT", nameAr: newSubAr, nameFr: newSubFr, nameEn: newSubEn }),
    });
    if (res.ok) {
      notifySuccess("تمت إضافة المادة");
      setNewSubAr("");
      setNewSubFr("");
      setNewSubEn("");
      await load();
    }
  };

  const toggleSubject = async (id: string) => {
    await fetch("/api/owner/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_SUBJECT", id }),
    });
    await load();
  };

  const addSchoolYear = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/owner/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ADD_SCHOOL_YEAR", educationLevelId: targetLevelId, nameAr: newYearAr }),
    });
    if (res.ok) {
      notifySuccess("تمت إضافة السنة الدراسية");
      setNewYearAr("");
      await load();
    }
  };

  const addCommune = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/owner/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ADD_COMMUNE", wilayaId: targetWilayaId, nameAr: newCommuneAr }),
    });
    if (res.ok) {
      notifySuccess("تمت إضافة البلدية");
      setNewCommuneAr("");
      await load();
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "إعدادات المنصة والبيانات" : "Platform Settings"}
        </h1>

        {settings && (
          <form onSubmit={saveSettings} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              {lang === "ar" ? "إعدادات الموقع والأسعار والدفع" : "Site, Pricing & Payment"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">اسم المنصة</label>
                <input
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الاشتراك الشهري ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.monthlyPrice}
                  onChange={(e) => setSettings({ ...settings, monthlyPrice: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الاشتراك السنوي ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.yearlyPrice}
                  onChange={(e) => setSettings({ ...settings, yearlyPrice: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">BaridiMob RIP</label>
                <input
                  value={settings.baridiMobRip}
                  onChange={(e) => setSettings({ ...settings, baridiMobRip: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">CCP</label>
                <input
                  value={settings.ccpAccount}
                  onChange={(e) => setSettings({ ...settings, ccpAccount: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">هاتف الأونر</label>
                <input
                  value={settings.ownerContactPhone}
                  onChange={(e) => setSettings({ ...settings, ownerContactPhone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">بريد الدعم</label>
                <input
                  value={settings.ownerContactEmail}
                  onChange={(e) => setSettings({ ...settings, ownerContactEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">تعليمات الدفع (بالعربية)</label>
              <textarea
                rows={2}
                value={settings.paymentInstructionsAr}
                onChange={(e) => setSettings({ ...settings, paymentInstructionsAr: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnNewUser}
                  onChange={(e) => setSettings({ ...settings, notifyOnNewUser: e.target.checked })}
                />
                <span>إشعار عند تسجيل مستخدم جديد</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnNewRequest}
                  onChange={(e) => setSettings({ ...settings, notifyOnNewRequest: e.target.checked })}
                />
                <span>إشعار عند طلب انضمام جديد</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnExpirySoon}
                  onChange={(e) => setSettings({ ...settings, notifyOnExpirySoon: e.target.checked })}
                />
                <span>إشعار عند اقتراب انتهاء الاشتراك</span>
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
            >
              <Save className="h-4 w-4" />
              حفظ الإعدادات
            </button>
          </form>
        )}

        {/* Subjects Management */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">إدارة المواد الدراسية</h2>
          <form onSubmit={addSubject} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              required
              value={newSubAr}
              onChange={(e) => setNewSubAr(e.target.value)}
              placeholder="الاسم بالعربية"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={newSubFr}
              onChange={(e) => setNewSubFr(e.target.value)}
              placeholder="Nom FR"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={newSubEn}
              onChange={(e) => setNewSubEn(e.target.value)}
              placeholder="Name EN"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
              <Plus className="h-4 w-4" />
              إضافة مادة
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => toggleSubject(s.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  s.isActive ? "bg-teal-50 border-teal-200 text-teal-800" : "bg-slate-100 border-slate-200 text-slate-400 line-through"
                }`}
              >
                {s.nameAr}
              </button>
            ))}
          </div>
        </div>

        {/* School Years & Communes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">إضافة سنة دراسية</h2>
            <form onSubmit={addSchoolYear} className="space-y-2">
              <select
                value={targetLevelId}
                onChange={(e) => setTargetLevelId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nameAr}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  required
                  value={newYearAr}
                  onChange={(e) => setNewYearAr(e.target.value)}
                  placeholder="اسم السنة الدراسية..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">
                  إضافة
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">إضافة بلدية لولاية</h2>
            <form onSubmit={addCommune} className="space-y-2">
              <select
                value={targetWilayaId}
                onChange={(e) => setTargetWilayaId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {wilayas.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.nameAr}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  required
                  value={newCommuneAr}
                  onChange={(e) => setNewCommuneAr(e.target.value)}
                  placeholder="اسم البلدية الجديدة..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">
                  إضافة
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
