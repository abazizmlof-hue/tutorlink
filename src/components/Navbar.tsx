"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "./AppProviders";
import { TutorLinkLogo } from "./TutorLinkLogo";
import { NotificationsBell } from "./NotificationsBell";
import {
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

export function Navbar() {
  const { lang, setLang, t, user, signOut, darkMode, setDarkMode } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <TutorLinkLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-slate-700">
            <Link href="/" className="rounded-xl px-3 py-2 hover:bg-teal-50 hover:text-teal-700 transition">
              {t.nav.home}
            </Link>
            <Link
              href="/teachers"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 hover:bg-teal-50 hover:text-teal-700 transition"
            >
              <Search className="h-4 w-4" />
              {t.nav.search}
            </Link>
            {(!user || user.role === "NORMAL_USER") && (
              <Link
                href="/join-teacher"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-teal-700 bg-teal-50/80 ring-1 ring-teal-100 hover:bg-teal-100 transition"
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
              <NotificationsBell />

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
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-teal-700 to-teal-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white btn-glow hover:brightness-110 transition"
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
                className="rounded-xl border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-xl bg-gradient-to-l from-teal-700 to-teal-600 px-4 py-2 text-sm font-semibold text-white btn-glow hover:brightness-110 transition"
              >
                {t.nav.signUp}
              </Link>
            </div>
          )}

          <button
            className="md:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            onClick={() => setMobileOpen((prev) => {
              const next = !prev;
              if (next) window.dispatchEvent(new Event("tutorlink:close-popovers"));
              return next;
            })}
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
