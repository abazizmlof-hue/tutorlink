"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProviders";
import { TutorLinkLogo } from "./TutorLinkLogo";
import { NotificationsBell } from "./NotificationsBell";
import {
  Clock,
  CreditCard,
  ExternalLink,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

export function OwnerShell({ children }: { children: React.ReactNode }) {
  const { lang, setLang, user, authLoading, signOut } = useApp();
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user || user.role !== "OWNER") return;
    let stopped = false;
    const check = async () => {
      try {
        const res = await fetch("/api/owner/pending-count", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = await res.json();
        if (!stopped) setPendingCount(Number(data.count) || 0);
      } catch {
        // Ignore network errors; the next tick retries.
      }
    };
    check();
    const timer = setInterval(check, 20000);
    const onChanged = () => check();
    window.addEventListener("tutorlink:requests-changed", onChanged);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("tutorlink:requests-changed", onChanged);
    };
  }, [user, pathname]);

  if (authLoading) {
    return <div className="min-h-screen bg-slate-950 text-white p-12 text-center">...</div>;
  }

  if (!user || user.role !== "OWNER") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 text-center space-y-4">
          <ShieldAlert className="h-12 w-12 text-rose-600 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">
            {lang === "ar" ? "منطقة محظورة - لوحة تحكم الأونر" : "Owner Access Only"}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === "ar"
              ? "هذه اللوحة مخصصة لصاحب المنصة فقط ومحمية بصلاحيات قاعدة البيانات."
              : "This console is restricted strictly to the platform Owner."}
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/auth/signin" className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
              {lang === "ar" ? "تسجيل الدخول" : "Sign In"}
            </Link>
            <Link href="/" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700">
              {lang === "ar" ? "الرئيسية" : "Home"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const nav = [
    { href: "/owner", labelAr: "لوحة الإحصائيات", labelEn: "Dashboard", icon: LayoutDashboard },
    { href: "/owner/requests", labelAr: "طلبات الانضمام", labelEn: "Pending Requests", icon: Clock },
    { href: "/owner/teachers", labelAr: "إدارة الأساتذة", labelEn: "Teachers", icon: GraduationCap },
    { href: "/owner/subscriptions", labelAr: "إدارة الاشتراكات", labelEn: "Subscriptions", icon: CreditCard },
    { href: "/owner/payments", labelAr: "إدارة المدفوعات", labelEn: "Payments", icon: Receipt },
    { href: "/owner/users", labelAr: "إدارة المستخدمين", labelEn: "Users", icon: Users },
    { href: "/owner/reviews", labelAr: "التقييمات والبلاغات", labelEn: "Reviews & Reports", icon: Flag },
    { href: "/owner/security", labelAr: "الأمان وسجل المحاولات", labelEn: "Security Log", icon: ShieldCheck },
    { href: "/owner/settings", labelAr: "الإعدادات", labelEn: "Settings", icon: Settings },
  ];

  const sidebar = (onNavigate?: () => void) => (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/owner" onClick={onNavigate}>
            <TutorLinkLogo dark size="sm" />
          </Link>
          <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
            OWNER
          </span>
        </div>

        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  active
                    ? "bg-teal-600 text-white"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{lang === "ar" ? item.labelAr : item.labelEn}</span>
                {item.href === "/owner/requests" && pendingCount > 0 && (
                  <span className="ms-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-extrabold text-white">
                    {pendingCount > 99 ? "99+" : pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-8 pt-4 border-t border-slate-800 space-y-2 text-xs">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2.5 text-slate-300 hover:text-white"
        >
          <span>{lang === "ar" ? "عرض الموقع العام" : "Public Site"}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="truncate text-slate-400">{user.email}</span>
          <button onClick={signOut} className="text-rose-400 hover:text-rose-300" title="Sign Out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Separate Owner Sidebar (desktop) */}
      <aside className="hidden lg:flex lg:w-68 bg-slate-950 text-slate-200 shrink-0 flex-col justify-between p-5">
        {sidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            aria-label={lang === "ar" ? "إغلاق القائمة" : "Close menu"}
            className="absolute inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] overflow-y-auto bg-slate-950 text-slate-200 flex flex-col justify-between p-5 shadow-2xl">
            {sidebar(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
              aria-label={lang === "ar" ? "القائمة" : "Menu"}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <p className="text-xs font-bold text-slate-400">TutorLink Admin Console</p>
              <p className="text-sm font-extrabold text-slate-900">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as "ar" | "fr" | "en")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
            >
              <option value="ar">العربية</option>
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
            <NotificationsBell />
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
