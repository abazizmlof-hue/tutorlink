"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TutorLinkLogo } from "@/components/TutorLinkLogo";
import { useApp } from "@/components/AppProviders";

export default function SignUpPage() {
  const { lang, refreshAuth, notifySuccess, notifyError } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر إنشاء الحساب");
      } else {
        await refreshAuth();
        notifySuccess(
          lang === "ar"
            ? "تم إنشاء حسابك بنجاح! يمكنك الآن تصفح الأساتذة أو التقديم كأستاذ."
            : "Account created successfully!"
        );
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col page-wash">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl p-8 glass-card space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <TutorLinkLogo />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {lang === "ar" ? "إنشاء حساب جديد" : lang === "fr" ? "Créer un compte" : "Create Account"}
            </h1>
            <p className="text-sm text-slate-500">
              {lang === "ar"
                ? "تسجيل موحد وسريع لجميع المستخدمين. يمكنك الترقية لحساب أستاذ لاحقاً في أي وقت."
                : "Unified registration for all users. You can apply as a teacher anytime later."}
            </p>
          </div>

          <a
            href="/api/auth/google"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-bold text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 transition"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            {lang === "ar" ? "التسجيل باستخدام Google" : "Sign up with Google"}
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
                {lang === "ar" ? "الاسم الكامل" : "Full Name"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === "ar" ? "مثال: محمد أمين" : "Full name"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
              />
            </div>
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "ar" ? "كلمة المرور" : "Password"}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
              />
            </div>
            <button
              disabled={loading}
              type="submit"
              className="w-full rounded-xl bg-gradient-to-l from-teal-700 to-teal-600 py-3 text-sm font-bold text-white btn-glow hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
            >
              {loading ? "..." : lang === "ar" ? "إنشاء حساب" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600">
            {lang === "ar" ? "لديك حساب بالفعل؟ " : "Already have an account? "}
            <Link href="/auth/signin" className="font-bold text-teal-700 hover:underline">
              {lang === "ar" ? "تسجيل الدخول" : "Sign In"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
