"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TutorLinkLogo } from "@/components/TutorLinkLogo";
import { useApp } from "@/components/AppProviders";

function SignInForm() {
  const { lang, refreshAuth, notifySuccess, notifyError } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const errorParam = searchParams.get("error");

  useEffect(() => {
    if (errorParam === "google_not_configured") {
      notifyError(
        lang === "ar"
          ? "تسجيل Google يتطلب إضافة مفاتيح GOOGLE_CLIENT_ID في ملف .env"
          : "Google OAuth requires GOOGLE_CLIENT_ID in .env"
      );
    } else if (errorParam === "account_suspended") {
      notifyError(lang === "ar" ? "تم إيقاف هذا الحساب من طرف الإدارة" : "Account suspended");
    } else if (errorParam === "account_blocked") {
      notifyError(lang === "ar" ? "تم حظر هذا الحساب. تواصل مع إدارة المنصة." : "This account is blocked");
    } else if (errorParam) {
      notifyError(lang === "ar" ? "تعذر تسجيل الدخول عبر Google" : "Google sign-in failed");
    }
  }, [errorParam, lang, notifyError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED") {
          notifyError(data.error || "يجب تفعيل بريدك الإلكتروني أولاً");
          router.push(`/auth/verify-email?email=${encodeURIComponent(data.email || email)}`);
          return;
        }
        notifyError(data.error || "بيانات الدخول غير صحيحة");
      } else {
        await refreshAuth();
        notifySuccess(lang === "ar" ? "تم تسجيل الدخول بنجاح" : "Signed in successfully");
        router.push(data.redirectTo || "/");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
      <div className="text-center space-y-2">
        <div className="flex justify-center">
          <TutorLinkLogo />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "تسجيل الدخول" : lang === "fr" ? "Connexion" : "Sign In"}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === "ar"
            ? "ادخل بحسابك لتصفح الأساتذة والتواصل معهم"
            : "Sign in to access your TutorLink account"}
        </p>
      </div>

      <a
        href="/api/auth/google"
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
          />
        </svg>
        {lang === "ar" ? "الدخول باستخدام Google" : "Continue with Google"}
      </a>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 text-xs font-semibold text-slate-400">
          {lang === "ar" ? "أو بالبريد الإلكتروني" : "or with email"}
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {lang === "ar" ? "البريد الإلكتروني" : "Email"}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              {lang === "ar" ? "كلمة المرور" : "Password"}
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              {lang === "ar" ? "نسيت كلمة المرور؟" : "Forgot password?"}
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <button
          disabled={loading}
          type="submit"
          className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
        >
          {loading ? "..." : lang === "ar" ? "تسجيل الدخول" : "Sign In"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        {lang === "ar" ? "ليس لديك حساب؟ " : "Don't have an account? "}
        <Link href="/auth/signup" className="font-bold text-teal-700 hover:underline">
          {lang === "ar" ? "أنشئ حساباً جديداً" : "Sign Up"}
        </Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={<div>...</div>}>
          <SignInForm />
        </Suspense>
      </main>
    </div>
  );
}
