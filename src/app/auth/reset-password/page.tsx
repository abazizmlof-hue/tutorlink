"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TutorLinkLogo } from "@/components/TutorLinkLogo";
import { useApp } from "@/components/AppProviders";

function ResetPasswordForm() {
  const { lang, refreshAuth, notifySuccess, notifyError } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      notifyError(lang === "ar" ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "تعذر تعيين كلمة المرور";
        setErrorMsg(msg);
        notifyError(msg);
        return;
      }
      await refreshAuth();
      notifySuccess(data.message || "تم تعيين كلمة المرور");
      router.push(data.redirectTo || "/");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-4">
        <p className="text-sm font-bold text-rose-700">
          {lang === "ar" ? "الرابط غير صالح أو ناقص." : "This link is not valid."}
        </p>
        <Link href="/auth/forgot-password" className="text-sm font-bold text-teal-700 hover:underline">
          {lang === "ar" ? "طلب رابط جديد" : "Request a new link"}
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
      <div className="text-center space-y-2">
        <div className="flex justify-center">
          <TutorLinkLogo />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "تعيين كلمة مرور جديدة" : "Set a new password"}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800">
            {errorMsg}
          </p>
        )}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {lang === "ar" ? "كلمة المرور الجديدة" : "New password"}
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {lang === "ar" ? "تأكيد كلمة المرور" : "Confirm password"}
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <button
          disabled={loading}
          type="submit"
          className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
        >
          {loading ? "..." : lang === "ar" ? "حفظ كلمة المرور" : "Save password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={<div>...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </main>
    </div>
  );
}
