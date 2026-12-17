"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { Ban, KeyRound, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";

interface AttemptRow {
  id: string;
  email: string;
  ip: string;
  success: boolean;
  reason: string;
  createdAt: string;
}

interface BlockRow {
  id: string;
  type: "IP" | "EMAIL";
  value: string;
  createdAt: string;
}

const REASON_LABELS: Record<string, string> = {
  WRONG_PASSWORD: "كلمة مرور خاطئة",
  UNKNOWN_EMAIL: "بريد غير مسجل",
  NO_PASSWORD: "حساب بدون كلمة سر",
  SUSPENDED: "حساب موقوف",
  BLOCKED: "محاولة من عنوان/حساب محظور",
  LOCKED: "محاولة أثناء القفل المؤقت",
  OWNER_LOGIN_OK: "دخول ناجح للأونر",
  CHANGE_PASSWORD_WRONG_CURRENT: "خطأ في كلمة السر الحالية",
};

export default function OwnerSecurityPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/owner/security", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setAttempts(data.attempts || []);
        setBlocks(data.blocks || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateBlock = async (method: "POST" | "DELETE", type: "IP" | "EMAIL", value: string) => {
    if (!value) return;
    const res = await fetch("/api/owner/security", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, value }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyError(data.error || "تعذر تنفيذ العملية");
    } else {
      notifySuccess(method === "POST" ? "تم الحظر" : "تم إلغاء الحظر");
      await load();
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notifyError("كلمتا المرور الجديدتان غير متطابقتين");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر تغيير كلمة المرور");
      } else {
        notifySuccess(data.message || "تم تغيير كلمة المرور بنجاح");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setSaving(false);
    }
  };

  const ar = lang === "ar";

  return (
    <OwnerShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {ar ? "الأمان وسجل المحاولات" : "Security & Attempts Log"}
          </h1>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {ar ? "تحديث" : "Refresh"}
          </button>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm font-semibold leading-relaxed">
            {ar
              ? "إذا كانت كلمة سر حسابك القديمة مستعملة في مواقع أخرى أو كانت كلمة السر الافتراضية، بدّلها الآن. تغيير كلمة السر يُخرج كل الأجهزة الأخرى من الحساب فوراً."
              : "If your old password was reused elsewhere or was a default one, change it now. Changing it signs out all other devices immediately."}
          </p>
        </div>

        {/* Change Password */}
        <form
          onSubmit={changePassword}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <KeyRound className="h-5 w-5 text-teal-700" />
            {ar ? "تغيير كلمة السر" : "Change Password"}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder={ar ? "كلمة السر الحالية" : "Current password"}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={ar ? "كلمة السر الجديدة (8 أحرف على الأقل)" : "New password (8+ chars)"}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={ar ? "تأكيد كلمة السر الجديدة" : "Confirm new password"}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? "..." : ar ? "حفظ كلمة السر الجديدة" : "Save New Password"}
          </button>
        </form>

        {/* Active Blocks */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Ban className="h-5 w-5 text-rose-600" />
            {ar ? "العناوين والحسابات المحظورة" : "Blocked IPs & Accounts"}
          </h2>
          {blocks.length === 0 ? (
            <p className="text-sm text-slate-500">{ar ? "لا يوجد أي حظر حالياً." : "No active blocks."}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {blocks.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                      {b.type}
                    </span>
                    <span dir="ltr" className="font-mono font-bold text-slate-800">{b.value}</span>
                  </span>
                  <button
                    onClick={() => updateBlock("DELETE", b.type, b.value)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    {ar ? "إلغاء الحظر" : "Unblock"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Attempts Log */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              {ar ? "سجل المحاولات" : "Attempts Log"}
            </h2>
          </div>
          {loading ? (
            <p className="p-8 text-center text-sm text-slate-500">...</p>
          ) : attempts.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {ar ? "لا توجد محاولات مسجلة بعد." : "No attempts logged yet."}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-4 text-start">{ar ? "الوقت" : "Time"}</th>
                  <th className="py-3 px-4 text-start">{ar ? "الحساب / البريد" : "Account / Email"}</th>
                  <th className="py-3 px-4 text-start">IP</th>
                  <th className="py-3 px-4 text-start">{ar ? "السبب" : "Reason"}</th>
                  <th className="py-3 px-4 text-end">{ar ? "إجراء" : "Action"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap" dir="ltr">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 truncate max-w-[220px]" dir="ltr">
                      {a.email || "—"}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono text-slate-700" dir="ltr">
                      {a.ip || "—"}
                    </td>
                    <td className="py-2.5 px-4 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          a.success
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {REASON_LABELS[a.reason] || a.reason}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {a.ip && a.ip !== "local" && (
                          <button
                            onClick={() => updateBlock("POST", "IP", a.ip)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                          >
                            <Ban className="h-3 w-3" />
                            {ar ? "حظر IP" : "Block IP"}
                          </button>
                        )}
                        {a.email && (
                          <button
                            onClick={() => updateBlock("POST", "EMAIL", a.email)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                          >
                            <Ban className="h-3 w-3" />
                            {ar ? "حظر الحساب" : "Block Account"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </OwnerShell>
  );
}

