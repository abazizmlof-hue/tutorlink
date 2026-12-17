"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { TutorLinkLogo } from "@/components/TutorLinkLogo";
import { useApp } from "@/components/AppProviders";

export default function ForgotPasswordPage() {
  const { lang, notifyError } = useApp();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error ||
          (lang === "ar" ? "تعذر إرسال الرابط. عاود جرّب بعد شوية." : "Could not send the link.");
        setErrorMsg(msg);
        notifyError(msg);
        return;
      }
      setErrorMsg("");
      setMessage(data.message || "");
      setDevResetUrl(data.devResetUrl || null);
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <TutorLinkLogo />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {lang === "ar" ? "نسيت كلمة المرور" : "Forgot password"}
            </h1>
            <p className="text-sm text-slate-500">
              {lang === "ar"
                ? "اكتب بريدك الإلكتروني وسنرسل لك رابطاً لتعيين كلمة مرور جديدة."
                : "Enter your email and we will send you a reset link."}
            </p>
          </div>

          {done ? (
            <div className="space-y-4">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                {message}
              </p>
              {devResetUrl && (
                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-bold text-amber-900">
                    {lang === "ar"
                      ? "لم يتم إعداد البريد الإلكتروني بعد. هذا هو رابط إعادة التعيين:"
                      : "Email is not configured yet. This is your reset link:"}
                  </p>
                  <a
                    href={devResetUrl}
                    className="block break-all text-sm font-bold text-teal-700 underline"
                  >
                    {devResetUrl}
                  </a>
                </div>
              )}
              <Link
                href="/auth/signin"
                className="block text-center text-sm font-bold text-teal-700 hover:underline"
              >
                {lang === "ar" ? "العودة لتسجيل الدخول" : "Back to sign in"}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800">
                  {errorMsg}
                </p>
              )}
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
              <button
                disabled={loading}
                type="submit"
                className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? "..." : lang === "ar" ? "إرسال الرابط" : "Send link"}
              </button>
              <p className="text-center text-sm text-slate-600">
                <Link href="/auth/signin" className="font-bold text-teal-700 hover:underline">
                  {lang === "ar" ? "العودة لتسجيل الدخول" : "Back to sign in"}
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
