"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DICT, Lang } from "@/lib/i18n";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: "NORMAL_USER" | "TEACHER" | "OWNER";
  status: "ACTIVE" | "SUSPENDED";
  canReview: boolean;
  preferredLang: string;
  teacherProfile?: {
    id: string;
    fullName: string;
    isSearchVisible: boolean;
    subscriptions: Array<{
      id: string;
      planType: "MONTHLY" | "YEARLY";
      status: "ACTIVE" | "PENDING" | "EXPIRED" | "SUSPENDED";
      startDate: string;
      endDate: string;
      price: number;
    }>;
  } | null;
}

interface ToastItem {
  id: string;
  type: "success" | "error";
  message: string;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof DICT)["ar"];
  user: AuthUser | null;
  authLoading: boolean;
  unreadNotifications: number;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  darkMode: boolean;
  setDarkMode: (enabled: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [darkMode, setDarkModeState] = useState(false);

  const applyHtmlDir = useCallback((nextLang: Lang) => {
    document.documentElement.lang = nextLang;
    document.documentElement.dir = nextLang === "ar" ? "rtl" : "ltr";
  }, []);

  const setLang = useCallback(
    (next: Lang) => {
      setLangState(next);
      localStorage.setItem("tutorlink_lang", next);
      applyHtmlDir(next);
    },
    [applyHtmlDir]
  );

  const setDarkMode = useCallback((enabled: boolean) => {
    setDarkModeState(enabled);
    localStorage.setItem("tutorlink_dark", enabled ? "1" : "0");
    if (enabled) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setUnreadNotifications(data.unreadNotifications || 0);
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("tutorlink_lang") as Lang | null;
    if (saved === "ar" || saved === "fr" || saved === "en") {
      setLangState(saved);
      applyHtmlDir(saved);
    } else {
      applyHtmlDir("ar");
    }
    refreshAuth();
  }, [applyHtmlDir, refreshAuth]);

  useEffect(() => {
    const saved = localStorage.getItem("tutorlink_dark");
    if (saved === "1") {
      setDarkModeState(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  // Apply role-based theme classes to body
  useEffect(() => {
    const body = document.body;
    body.classList.remove("role-student", "role-teacher", "role-owner", "role-guest");
    
    if (user) {
      if (user.role === "TEACHER") {
        body.classList.add("role-teacher");
      } else if (user.role === "OWNER") {
        body.classList.add("role-owner");
      } else {
        body.classList.add("role-student");
      }
    } else {
      body.classList.add("role-guest");
    }
  }, [user]);

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const notifySuccess = useCallback((m: string) => addToast("success", m), [addToast]);
  const notifyError = useCallback((m: string) => addToast("error", m), [addToast]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    setUser(null);
    setUnreadNotifications(0);
    window.location.href = "/";
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: DICT[lang],
        user,
        authLoading,
        unreadNotifications,
        refreshAuth,
        signOut,
        notifySuccess,
        notifyError,
        darkMode,
        setDarkMode,
      }}
    >
      {children}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg border text-sm font-medium transition-all ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-100"
                : "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-900/30 dark:border-rose-800 dark:text-rose-100"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5 dark:text-rose-400" />
            )}
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== toast.id))}
              className="text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}
