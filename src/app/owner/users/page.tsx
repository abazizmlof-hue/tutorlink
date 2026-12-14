"use client";

import React, { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { Search } from "lucide-react";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  canReview: boolean;
  createdAt: string;
}

export default function OwnerUsersPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");

  const load = async (query = "") => {
    const res = await fetch(`/api/owner/users?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateUser = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/owner/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم تحديث الحساب" : "User updated");
      await load(q);
    } else {
      notifyError(data.error || "تعذر التحديث");
    }
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {lang === "ar" ? "إدارة المستخدمين" : "Users Management"}
        </h1>

        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute top-3 start-3" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              load(e.target.value);
            }}
            placeholder={lang === "ar" ? "بحث عن مستخدم بالاسم أو البريد..." : "Search users..."}
            className="w-full rounded-xl border border-slate-200 bg-white ps-9 pe-3 py-2 text-sm"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الاسم" : "Name"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "البريد الإلكتروني" : "Email"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الصلاحية" : "Role"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "تاريخ التسجيل" : "Joined"}</th>
                <th className="py-3 px-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                <th className="py-3 px-4 text-end">{lang === "ar" ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{u.email}</td>
                  <td className="py-3 px-4 text-xs font-bold">{u.role}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end text-xs">
                    {u.role !== "OWNER" && (
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() =>
                            updateUser(u.id, {
                              status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 font-bold ${
                            u.status === "ACTIVE"
                              ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.status === "ACTIVE" ? (lang === "ar" ? "إيقاف" : "Suspend") : lang === "ar" ? "تفعيل" : "Activate"}
                        </button>
                        <button
                          onClick={() => updateUser(u.id, { canReview: !u.canReview })}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-slate-700"
                        >
                          {u.canReview ? (lang === "ar" ? "منع التقييم" : "Ban Reviews") : lang === "ar" ? "سماح التقييم" : "Allow Reviews"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </OwnerShell>
  );
}
