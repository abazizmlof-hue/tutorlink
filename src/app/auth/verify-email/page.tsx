"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TutorLinkLogo } from "@/components/TutorLinkLogo";
import { useApp } from "@/components/AppProviders";

function VerifyEmailForm() {
  const { lang, refreshAuth, notifySuccess, notifyError } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = (searchParams.get("email") || "").trim().toLowerCase();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("tl_dev_code");
    if (saved) setDevCode(saved);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((v) => v - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "كود التحقق غير صحيح");
        return;
      }
      sessionStorage.removeItem("tl_dev_code");
      await refreshAuth();
      notifySuccess(data.message || "تم تفعيل حسابك بنجاح");
      router.push(data.redirectTo || "/");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || resending || cooldown > 0) return;
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر إعادة إرسال الكود");
        return;
      }
      if (data.devCode) {
        setDevCode(data.devCode);
        sessionStorage.setItem("tl_dev_code", data.devCode);
      }
      setCooldown(60);
      notifySuccess(lang === "ar" ? "تم إرسال كود جديد إلى بريدك." : "A new code was sent.");
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-4">
        <p className="text-sm text-slate-600">
          {lang === "ar" ? "البريد الإلكتروني غير محدد." : "Email address is missing."}
        </p>
        <Link href="/auth/signup" className="font-bold text-teal-700 hover:underline">
          {lang === "ar" ? "العودة لإنشاء حساب" : "Back to sign up"}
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
          {lang === "ar" ? "تفعيل البريد الإلكتروني" : "Verify your email"}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === "ar" ? "أدخل كود التحقق المكون من 6 أرقام المرسل إلى:" : "Enter the 6-digit code sent to:"}{" "}
          <span dir="ltr" className="font-bold text-slate-700">{email}</span>
        </p>
      </div>

      {devCode && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-bold text-amber-800">
          DEV CODE: <span dir="ltr">{devCode}</span>
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          dir="ltr"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-center text-2xl font-extrabold tracking-[0.5em] focus:border-teal-600 focus:bg-white focus:outline-none"
        />
        <button
          disabled={loading || code.length !== 6}
          type="submit"
          className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
        >
          {loading ? "..." : lang === "ar" ? "تفعيل الحساب" : "Verify"}
        </button>
      </form>

      <div className="text-center space-y-2 text-sm text-slate-600">
        <p>{lang === "ar" ? "لم يصلك الكود؟" : "Didn't receive the code?"}</p>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="font-bold text-teal-700 hover:underline disabled:opacity-50 cursor-pointer"
        >
          {resending
            ? "..."
            : cooldown > 0
              ? lang === "ar"
                ? `إعادة الإرسال بعد ${cooldown} ثانية`
                : `Resend in ${cooldown}s`
              : lang === "ar"
                ? "إعادة إرسال الكود"
                : "Resend code"}
        </button>
        <p className="text-xs text-slate-400">
          {lang === "ar" ? "الكود صالح لمدة 10 دقائق." : "The code is valid for 10 minutes."}
        </p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">...</div>}>
          <VerifyEmailForm />
        </Suspense>
      </main>
    </div>
  );
}
