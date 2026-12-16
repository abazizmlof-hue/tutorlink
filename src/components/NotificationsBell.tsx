"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, Trash2 } from "lucide-react";
import { useApp } from "./AppProviders";
import { playNewRequestSound, unlockAudio } from "@/lib/sound";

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

export function NotificationsBell() {
  const { lang, t, user, unreadNotifications, refreshAuth } = useApp();
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
    } catch {
      setError(true);
      setItems(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // Close the dropdown on outside click, Escape, or when another menu opens.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onCloseRequest = () => setOpen(false);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("tutorlink:close-popovers", onCloseRequest);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("tutorlink:close-popovers", onCloseRequest);
    };
  }, [open]);

  // Browsers block audio until the user interacts with the page once.
  useEffect(() => {
    if (!user || user.role !== "OWNER") return;
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [user]);

  // Poll for new notifications so the owner gets a sound + badge update.
  useEffect(() => {
    if (!user) {
      seenIdsRef.current = null;
      return;
    }
    let stopped = false;

    const check = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = await res.json();
        const list: NotificationItem[] = Array.isArray(data.notifications)
          ? data.notifications
          : [];
        const seen = seenIdsRef.current;
        if (seen === null) {
          seenIdsRef.current = new Set(list.map((n) => n.id));
        } else {
          const fresh = list.filter((n) => !seen.has(n.id));
          if (fresh.length > 0) {
            for (const n of fresh) seen.add(n.id);
            if (user.role === "OWNER" && fresh.some((n) => !n.isRead)) {
              playNewRequestSound();
            }
            await refreshAuth();
            window.dispatchEvent(new Event("tutorlink:requests-changed"));
          }
        }
        if (openRef.current) setItems(list);
      } catch {
        // Ignore network errors; the next tick retries.
      }
    };

    check();
    const timer = setInterval(check, 20000);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, refreshAuth]);

  if (!user) return null;

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setItems((prev) => (prev ? prev.map((n) => ({ ...n, isRead: true })) : prev));
      await refreshAuth();
    } catch {
      // Keep the current list; the next open reloads it.
    }
  };

  const clearAll = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/notifications", { method: "DELETE" });
      if (res.ok) {
        setItems([]);
        await refreshAuth();
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setClearing(false);
    }
  };

  const openNotification = async (n: NotificationItem) => {
    setOpen(false);
    if (!n.isRead) {
      try {
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: n.id }),
        });
        setItems((prev) =>
          prev ? prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)) : prev
        );
        await refreshAuth();
      } catch {
        // Navigation should still work even if marking read fails.
      }
    }
    if (n.link && n.link !== "#") {
      router.push(n.link);
    }
  };

  const hasUnread = items?.some((n) => !n.isRead) ?? false;
  const hasItems = Boolean(items && items.length > 0);

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition"
        aria-label={t.nav.notifications}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
            {unreadNotifications > 99 ? "99+" : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-5rem)] sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <span className="font-bold text-sm text-slate-900">{t.nav.notifications}</span>
            <div className="flex items-center gap-3">
              {hasUnread && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {lang === "ar" ? "تحديد الكل كمقروء" : lang === "fr" ? "Tout lire" : "Mark all read"}
                </button>
              )}
              {hasItems && (
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={clearing}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline disabled:opacity-50"
                >
                  {clearing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  {lang === "ar" ? "مسح الكل" : lang === "fr" ? "Tout effacer" : "Clear all"}
                </button>
              )}
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {loading && !items ? (
              <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                {lang === "ar" ? "جاري تحميل الإشعارات..." : lang === "fr" ? "Chargement..." : "Loading..."}
              </div>
            ) : error ? (
              <div className="p-6 text-center text-sm text-slate-500 space-y-2">
                <p>
                  {lang === "ar"
                    ? "تعذر تحميل الإشعارات. حاول مرة أخرى."
                    : lang === "fr"
                      ? "Impossible de charger les notifications."
                      : "Could not load notifications."}
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50"
                >
                  {lang === "ar" ? "إعادة المحاولة" : lang === "fr" ? "Réessayer" : "Retry"}
                </button>
              </div>
            ) : !items || items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                {lang === "ar"
                  ? "ما عندك إشعارات حالياً"
                  : lang === "fr"
                    ? "Vous n'avez aucune notification"
                    : "You have no notifications"}
              </p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openNotification(n)}
                  className={`block w-full text-start px-4 py-3 hover:bg-slate-50 transition ${
                    n.isRead ? "bg-white" : "bg-teal-50/50"
                  }`}
                >
                  <p className="flex items-start gap-2 text-sm font-bold text-slate-900">
                    {!n.isRead && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600" />
                    )}
                    <span>{lang === "fr" ? n.titleFr : lang === "en" ? n.titleEn : n.titleAr}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {lang === "fr" ? n.bodyFr : lang === "en" ? n.bodyEn : n.bodyAr}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleString(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
