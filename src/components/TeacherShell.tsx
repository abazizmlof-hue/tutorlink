"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { useApp } from "./AppProviders";
import { playNewRequestSound } from "@/lib/sound";
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Star,
  UserCog,
  ExternalLink,
} from "lucide-react";

export function TeacherShell({
  children,
  hasActiveSubscription = true,
}: {
  children: React.ReactNode;
  hasActiveSubscription?: boolean;
}) {
  const { lang, user, authLoading } = useApp();
  const pathname = usePathname();

  const [soundOn, setSoundOn] = useState(true);
  const [newCount, setNewCount] = useState(0);
  const [showAlert, setShowAlert] = useState(false);
  const lastCountRef = useRef<number | null>(null);

  const isTeacherArea = Boolean(
    user && (user.role === "TEACHER" || user.role === "OWNER") && user.teacherProfile
  );

  useEffect(() => {
    setSoundOn(localStorage.getItem("tutorlink_sound") !== "off");
  }, []);

  useEffect(() => {
    if (!isTeacherArea) return;

    let stopped = false;
    const check = async () => {
      try {
        const res = await fetch("/api/teacher/inquiries/new-count", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = await res.json();
        const count = Number(data.count) || 0;
        const previous = lastCountRef.current;
        lastCountRef.current = count;
        setNewCount(count);

        if (previous !== null && count > previous) {
          setShowAlert(true);
          if (localStorage.getItem("tutorlink_sound") !== "off") {
            playNewRequestSound();
          }
        }
      } catch {
        // Ignore network errors; the next tick retries.
      }
    };

    check();
    const timer = setInterval(check, 20000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [isTeacherArea]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem("tutorlink_sound", next ? "on" : "off");
    if (next) playNewRequestSound();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="p-12 text-center text-slate-500">...</div>
      </div>
    );
  }

  if (!user || (user.role !== "TEACHER" && user.role !== "OWNER") || !user.teacherProfile) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-lg my-20 rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            {lang === "ar" ? "لوحة تحكم الأستاذ" : "Teacher Dashboard"}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === "ar"
              ? "هذه اللوحة مخصصة للأساتذة المفعلين فقط. يمكنك الاشتراك الآن ليتم تفعيل حسابك."
              : "This area is restricted to activated teachers."}
          </p>
          <Link
            href="/join-teacher"
            className="inline-block rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white"
          >
            {lang === "ar" ? "انضم كأستاذ" : "Join as a Teacher"}
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: "/teacher", labelAr: "ملخص الحساب", labelEn: "Overview", icon: LayoutDashboard },
    { href: "/teacher/profile", labelAr: "الملف والمواد والمستويات", labelEn: "Profile & Subjects", icon: UserCog },
    { href: "/teacher/schedule", labelAr: "جدول الحصص", labelEn: "Schedule", icon: CalendarDays },
    { href: "/teacher/inquiries", labelAr: "التقديمات", labelEn: "Requests", icon: MessageSquare },
    { href: "/teacher/reviews", labelAr: "التقييمات", labelEn: "Reviews", icon: Star },
    { href: "/teacher/subscription", labelAr: "الاشتراك والتجديد", labelEn: "Subscription", icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!hasActiveSubscription && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-sm">
                  {lang === "ar"
                    ? "انتهى اشتراكك أو تم إيقافه مؤقتاً"
                    : "Your subscription is expired or suspended"}
                </p>
                <p className="text-xs text-rose-700 mt-0.5">
                  {lang === "ar"
                    ? "تم إخفاء ملفك الشخصي من نتائج البحث العامة وتعطيل التعديلات. يرجى تجديد الاشتراك لإعادة التفعيل."
                    : "Your public profile is hidden and editing is locked until renewal."}
                </p>
              </div>
            </div>
            <Link
              href="/teacher/subscription"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              {lang === "ar" ? "طلب تجديد الاشتراك" : "Renew Subscription"}
            </Link>
          </div>
        )}

        {showAlert && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-4 text-teal-900">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-teal-700 shrink-0" />
              <p className="text-sm font-extrabold">
                {lang === "ar"
                  ? `وصل تقديم جديد. لديك ${newCount} تقديماً غير مقروء.`
                  : `A new request arrived. You have ${newCount} unread.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/teacher/inquiries"
                onClick={() => setShowAlert(false)}
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                {lang === "ar" ? "عرض التقديمات" : "View requests"}
              </Link>
              <button
                onClick={() => setShowAlert(false)}
                className="rounded-xl border border-teal-300 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
              >
                {lang === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3 space-y-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1">
              <div className="pb-3 mb-2 border-b border-slate-100">
                <p className="text-xs font-bold text-teal-700">
                  {lang === "ar" ? "لوحة الأستاذ" : "Teacher Portal"}
                </p>
                <p className="font-extrabold text-slate-900 truncate">
                  {user.teacherProfile.fullName}
                </p>
              </div>

              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                      active
                        ? "bg-teal-700 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{lang === "ar" ? item.labelAr : item.labelEn}</span>
                  </Link>
                );
              })}

              <div className="pt-3 mt-3 border-t border-slate-100 space-y-2">
                <Link
                  href={`/teachers/${user.teacherProfile.id}`}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <span>{lang === "ar" ? "معاينة ملفي العام" : "View Public Profile"}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>

                <button
                  onClick={toggleSound}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                    soundOn
                      ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {soundOn ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                    {lang === "ar" ? "صوت التنبيه" : "Alert sound"}
                  </span>
                  <span>{soundOn ? (lang === "ar" ? "مفعّل" : "On") : lang === "ar" ? "مغلق" : "Off"}</span>
                </button>
              </div>
            </div>
          </aside>

          <section className="lg:col-span-9">{children}</section>
        </div>
      </div>
    </div>
  );
}
