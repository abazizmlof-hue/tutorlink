"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "./AppProviders";
import { TutorLinkLogo } from "./TutorLinkLogo";
import {
  Bell,
  ChevronDown,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sun,
  Moon,
  X,
} from "lucide-react";

interface NotificationItem {
  id: string;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  bodyAr: string;
  bodyFr: string;
  bodyEn: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export function Navbar() {
  const { lang, setLang, t, user, unreadNotifications, refreshAuth, signOut, darkMode, setDarkMode } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadNotifications = async () => {
    if (!user) return;
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications || []);
    }
  };

  useEffect(() => {
    if (notifOpen && user) {
      loadNotifications();
    }
  }, [notifOpen, user]);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await loadNotifications();
    await refreshAuth();
  };

  const markAsRead = async (notificationId: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notificationId }),
    });
    await loadNotifications();
    await refreshAuth();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <TutorLinkLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-slate-700">
            <Link href="/" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-teal-700 transition">
              {t.nav.home}
            </Link>
            <Link
              href="/teachers"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-teal-700 transition"
            >
              <Search className="h-4 w-4" />
              {t.nav.search}
            </Link>
            {(!user || user.role === "NORMAL_USER") && (
              <Link
                href="/join-teacher"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-teal-700 bg-teal-50 hover:bg-teal-100 transition"
              >
                <GraduationCap className="h-4 w-4" />
                {t.nav.joinTeacher}
              </Link>
            )}
          </nav>
        </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Switcher */}
            <div className="relative inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Globe className="h-3.5 w-3.5 text-teal-600 me-1" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as "ar" | "fr" | "en")}
                className="bg-transparent text-slate-700 focus:outline-none cursor-pointer dark:text-slate-100"
              >
                <option value="ar" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  العربية
                </option>
                <option value="fr" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  FR
                </option>
                <option value="en" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  EN
                </option>
              </select>
            </div>

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label={darkMode ? (lang === "ar" ? "الوضع الفاتح" : "Light mode") : (lang === "ar" ? "الوضع الداكن" : "Dark mode")}
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

          {user ? (
            <>
              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition"
                  aria-label={t.nav.notifications}
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="font-bold text-sm text-slate-900">{t.nav.notifications}</span>
                      <button
                        onClick={markAllRead}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {lang === "ar" ? "تحديد الكل كمقروء" : lang === "fr" ? "Tout lire" : "Mark all read"}
                      </button>
                      </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-slate-500">
                          {lang === "ar" ? "لا توجد إشعارات حالياً" : "No notifications"}
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={async () => {
                              setNotifOpen(false);
                              if (!n.isRead) await markAsRead(n.id);
                              if (n.link && n.link !== "#") {
                                window.location.href = n.link;
                              }
                            }}
                            className={`block w-full text-start px-4 py-3 hover:bg-slate-50 transition ${
                              n.isRead ? "bg-white" : "bg-teal-50/50"
                            }`}
                          >
                            <p className="text-sm font-bold text-slate-900">
                              {lang === "fr" ? n.titleFr : lang === "en" ? n.titleEn : n.titleAr}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                              {lang === "fr" ? n.bodyFr : lang === "en" ? n.bodyEn : n.bodyAr}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user.role === "OWNER" && (
                <Link
                  href="/owner"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  {t.nav.ownerDashboard}
                </Link>
              )}

              {user.role === "TEACHER" && (
                <Link
                  href="/teacher"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {t.nav.teacherDashboard}
                </Link>
              )}

              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-xs font-bold text-slate-700 max-w-[130px] truncate">{user.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                <button
                  onClick={signOut}
                  className="text-slate-500 hover:text-rose-600 transition"
                  title={t.nav.signOut}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/auth/signin"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 shadow-sm transition"
              >
                {t.nav.signUp}
              </Link>
            </div>
          )}

          <button
            className="md:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 px-4 py-4 space-y-2">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            {t.nav.home}
          </Link>
          <Link
            href="/teachers"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            {t.nav.search}
          </Link>
          <Link
            href="/join-teacher"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 font-semibold text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-900/30"
          >
            {t.nav.joinTeacher}
          </Link>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="w-full text-start rounded-lg px-3 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            {darkMode ? (lang === "ar" ? "الوضع الفاتح" : "Light Mode") : (lang === "ar" ? "الوضع الداكن" : "Dark Mode")}
          </button>
          {user ? (
            <>
              {user.role === "OWNER" && (
                <Link
                  href="/owner"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 font-semibold bg-slate-900 text-white"
                >
                  {t.nav.ownerDashboard}
                </Link>
              )}
              {user.role === "TEACHER" && (
                <Link
                  href="/teacher"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 font-semibold bg-teal-700 text-white"
                >
                  {t.nav.teacherDashboard}
                </Link>
              )}
              <button
                onClick={signOut}
                className="w-full text-start rounded-lg px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50"
              >
                {t.nav.signOut} ({user.name})
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/auth/signin"
                onClick={() => setMobileOpen(false)}
                className="text-center rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/auth/signup"
                onClick={() => setMobileOpen(false)}
                className="text-center rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white"
              >
                {t.nav.signUp}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
