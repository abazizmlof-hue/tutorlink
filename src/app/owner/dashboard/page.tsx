"use client";

import { useEffect, useState } from "react";
import { OwnerShell } from "@/components/OwnerShell";
import { useApp } from "@/components/AppProviders";
import { SUB_STATUS_LABELS } from "@/lib/i18n";
import { SetDaysControl } from "@/components/SetDaysControl";
import { Search, ShieldCheck, DollarSign, Users, CreditCard, Activity } from "lucide-react";

interface UnifiedRow {
  type: "subscription" | "payment" | "user" | "teacher";
  id: string;
  userId?: string;
  teacherName?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  userStatus?: string;
  planType?: string;
  price?: number;
  startDate?: string;
  endDate?: string;
  daysRemaining?: number;
  status?: string;
  amount?: number;
  planTypePayment?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  paidAt?: string;
  verifiedAt?: string | null;
  referenceCode?: string;
  proofUrl?: string | null;
  createdAt?: string;
  isSearchVisible?: boolean;
  profileViews?: number;
  averageRating?: number;
  totalReviews?: number;
}

export default function OwnerDashboardPage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [data, setData] = useState<UnifiedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "subscriptions" | "payments" | "users" | "teachers">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "amount" | "name" | "status">("date");

  const load = async () => {
    setLoading(true);
    try {
      const [subsRes, paysRes, usersRes] = await Promise.all([
        fetch("/api/owner/subscriptions", { cache: "no-store" }),
        fetch("/api/owner/payments", { cache: "no-store" }),
        fetch("/api/owner/users", { cache: "no-store" }),
      ]);

      const unified: UnifiedRow[] = [];

      if (subsRes.ok) {
        const subsData = await subsRes.json();
        for (const s of subsData.subscriptions || []) {
          unified.push({
            type: "subscription",
            id: s.id,
            teacherName: s.teacher?.fullName,
            userEmail: s.teacher?.user?.email,
            planType: s.planType,
            price: s.price,
            startDate: s.startDate,
            endDate: s.endDate,
            daysRemaining: s.daysRemaining,
            status: s.status,
            isSearchVisible: s.teacher?.isSearchVisible,
          });
        }
      }

      if (paysRes.ok) {
        const paysData = await paysRes.json();
        for (const p of paysData.payments || []) {
          unified.push({
            type: "payment",
            id: p.id,
            teacherName: p.teacher?.fullName,
            userName: p.user?.name,
            userEmail: p.user?.email,
            amount: p.amount,
            planTypePayment: p.planType,
            paymentMethod: p.paymentMethod,
            paymentStatus: p.status,
            paidAt: p.paidAt,
            verifiedAt: p.verifiedAt,
            referenceCode: p.referenceCode,
            proofUrl: p.proofUrl,
            createdAt: p.createdAt,
          });
        }
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        for (const u of usersData.users || []) {
          if (u.role === "TEACHER" && u.teacherProfile) {
            unified.push({
              type: "teacher",
              id: u.teacherProfile.id,
              userId: u.id,
              teacherName: u.teacherProfile.fullName,
              userEmail: u.email,
              userRole: u.role,
              userStatus: u.status,
              isSearchVisible: u.teacherProfile.isSearchVisible,
              profileViews: u.teacherProfile.profileViews,
              averageRating: u.teacherProfile.averageRating,
              totalReviews: u.teacherProfile.totalReviews,
              createdAt: u.createdAt,
            });
          } else {
            unified.push({
              type: "user",
              id: u.id,
              userName: u.name,
              userEmail: u.email,
              userRole: u.role,
              userStatus: u.status,
              createdAt: u.createdAt,
            });
          }
        }
      }

      setData(unified);
    } catch (err) {
      console.error("Load dashboard error:", err);
      notifyError("تعذر تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (id: string, payload: Record<string, unknown>) => {
    let endpoint = "";
    if (payload.action?.toString().includes("PLAN") || payload.action?.toString().includes("SUSPEND") || payload.action?.toString().includes("ACTIVATE") || payload.action?.toString().includes("EXTEND") || payload.action?.toString().includes("REDUCE") || payload.action?.toString().includes("RENEW")) {
      endpoint = `/api/owner/subscriptions/${id}`;
    } else if (payload.action?.toString().includes("VERIFY") || payload.action?.toString().includes("REJECT")) {
      endpoint = `/api/owner/payments/${id}`;
    } else if (payload.action?.toString().includes("ROLE") || payload.action?.toString().includes("SUSPEND_USER")) {
      endpoint = `/api/owner/users/${id}`;
    }

    if (!endpoint) return;

    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const resData = await res.json();
    if (res.ok) {
      notifySuccess(resData.message || "تم التحديث");
      await load();
    } else {
      notifyError(resData.error || "تعذر التحديث");
    }
  };

  const filteredData = data.filter((item) => {
    const matchesSearch = searchQuery === "" || 
      item.teacherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.referenceCode?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTab = activeTab === "all" || 
      (activeTab === "subscriptions" && item.type === "subscription") ||
      (activeTab === "payments" && item.type === "payment") ||
      (activeTab === "users" && (item.type === "user" || item.type === "teacher")) ||
      (activeTab === "teachers" && item.type === "teacher");
    
    const matchesStatus = statusFilter === "" || item.status === statusFilter || item.paymentStatus === statusFilter || item.userStatus === statusFilter;

    return matchesSearch && matchesTab && matchesStatus;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    if (sortBy === "date") {
      const dateA = new Date(a.createdAt || a.startDate || a.paidAt || 0).getTime();
      const dateB = new Date(b.createdAt || b.startDate || b.paidAt || 0).getTime();
      return dateB - dateA;
    }
    if (sortBy === "amount") {
      return (b.price || b.amount || 0) - (a.price || a.amount || 0);
    }
    if (sortBy === "name") {
      const nameA = (a.teacherName || a.userName || "").toLowerCase();
      const nameB = (b.teacherName || b.userName || "").toLowerCase();
      return nameA.localeCompare(nameB);
    }
    if (sortBy === "status") {
      const statusA = (a.status || a.paymentStatus || a.userStatus || "").toLowerCase();
      const statusB = (b.status || b.paymentStatus || b.userStatus || "").toLowerCase();
      return statusA.localeCompare(statusB);
    }
    return 0;
  });

  const getStatusBadge = (status: string, type: string) => {
    const base = "rounded-full px-2.5 py-0.5 text-xs font-bold ";
    if (type === "subscription") {
      if (status === "ACTIVE") return base + "bg-emerald-50 text-emerald-700";
      if (status === "EXPIRED") return base + "bg-rose-50 text-rose-700";
      if (status === "PENDING") return base + "bg-amber-50 text-amber-700";
      return base + "bg-slate-100 text-slate-700";
    }
    if (type === "payment") {
      if (status === "VERIFIED") return base + "bg-emerald-50 text-emerald-700";
      if (status === "REJECTED") return base + "bg-rose-50 text-rose-700";
      return base + "bg-amber-50 text-amber-700";
    }
    if (type === "user") {
      if (status === "ACTIVE") return base + "bg-emerald-50 text-emerald-700";
      return base + "bg-rose-50 text-rose-700";
    }
    return base + "bg-slate-100 text-slate-700";
  };

  const getStatusLabel = (status: string) => {
    return SUB_STATUS_LABELS[status]?.[lang] || status;
  };

  const stats = {
    activeSubs: data.filter(d => d.type === "subscription" && d.status === "ACTIVE").length,
    expiredSubs: data.filter(d => d.type === "subscription" && d.status === "EXPIRED").length,
    pendingPayments: data.filter(d => d.type === "payment" && d.paymentStatus === "PENDING").length,
    totalTeachers: data.filter(d => d.type === "teacher").length,
    totalUsers: data.filter(d => d.type === "user").length,
    totalRevenue: data.filter(d => d.type === "payment" && d.paymentStatus === "VERIFIED").reduce((sum, d) => sum + (d.amount || 0), 0),
  };

  return (
    <OwnerShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {lang === "ar" ? "لوحة التحكم الموحدة" : "Unified Dashboard"}
          </h1>
          <button onClick={load} disabled={loading} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition flex items-center gap-2">
            <Activity className="h-4 w-4" />
            {lang === "ar" ? "تحديث" : "Refresh"}
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "اشتراكات نشطة" : "Active Subs"}</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.activeSubs}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "منتهية" : "Expired"}</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-1">{stats.expiredSubs}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "مدفوعات معلقة" : "Pending Payments"}</p>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.pendingPayments}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "الأساتذة" : "Teachers"}</p>
            <p className="text-2xl font-extrabold text-teal-700 mt-1">{stats.totalTeachers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "المستخدمين" : "Users"}</p>
            <p className="text-2xl font-extrabold text-slate-700 mt-1">{stats.totalUsers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold text-slate-500">{lang === "ar" ? "الإيرادات" : "Revenue"}</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">${stats.totalRevenue.toFixed(2)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === "ar" ? "بحث بالاسم، الإيميل، المرجع..." : "Search by name, email, reference..."}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <select value={activeTab} onChange={(e) => setActiveTab(e.target.value as typeof activeTab)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none">
              <option value="all">{lang === "ar" ? "الكل" : "All"}</option>
              <option value="subscriptions">{lang === "ar" ? "الاشتراكات" : "Subscriptions"}</option>
              <option value="payments">{lang === "ar" ? "المدفوعات" : "Payments"}</option>
              <option value="teachers">{lang === "ar" ? "الأساتذة" : "Teachers"}</option>
              <option value="users">{lang === "ar" ? "المستخدمين" : "Users"}</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none">
              <option value="">{lang === "ar" ? "كل الحالات" : "All Statuses"}</option>
              <option value="ACTIVE">{lang === "ar" ? "نشط" : "Active"}</option>
              <option value="EXPIRED">{lang === "ar" ? "منتهي" : "Expired"}</option>
              <option value="PENDING">{lang === "ar" ? "معلق" : "Pending"}</option>
              <option value="VERIFIED">{lang === "ar" ? "محقق" : "Verified"}</option>
              <option value="REJECTED">{lang === "ar" ? "مرفوض" : "Rejected"}</option>
              <option value="SUSPENDED">{lang === "ar" ? "موقوف" : "Suspended"}</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none">
              <option value="date">{lang === "ar" ? "الأحدث" : "Newest"}</option>
              <option value="amount">{lang === "ar" ? "المبلغ" : "Amount"}</option>
              <option value="name">{lang === "ar" ? "الاسم" : "Name"}</option>
              <option value="status">{lang === "ar" ? "الحالة" : "Status"}</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">
            {lang === "ar" ? `إظهار ${filteredData.length} من ${data.length} سجل` : `Showing ${filteredData.length} of ${data.length} records`}
          </p>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center">
              <Activity className="h-8 w-8 animate-spin text-teal-600 mx-auto mb-2" />
              <p className="text-slate-500">{lang === "ar" ? "جاري التحميل..." : "Loading..."}</p>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              {lang === "ar" ? "لا توجد بيانات مطابقة" : "No matching records"}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "النوع" : "Type"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "الاسم / الأستاذ" : "Name / Teacher"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "الإيميل" : "Email"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "الخطة / المبلغ" : "Plan / Amount"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "التواريخ" : "Dates"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                  <th className="py-3 px-4 text-start">{lang === "ar" ? "معلومات إضافية" : "Details"}</th>
                  <th className="py-3 px-4 text-end">{lang === "ar" ? "الإجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedData.map((item) => (
                  <tr key={`${item.type}-${item.id}`} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.type === "subscription" ? "bg-teal-50 text-teal-700" :
                        item.type === "payment" ? "bg-amber-50 text-amber-700" :
                        item.type === "teacher" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
                      }`}>
                        {item.type === "subscription" && <DollarSign className="h-3 w-3" />}
                        {item.type === "payment" && <CreditCard className="h-3 w-3" />}
                        {item.type === "teacher" && <ShieldCheck className="h-3 w-3" />}
                        {item.type === "user" && <Users className="h-3 w-3" />}
                        {lang === "ar" 
                          ? (item.type === "subscription" ? "اشتراك" : item.type === "payment" ? "دفعة" : item.type === "teacher" ? "أستاذ" : "مستخدم")
                          : (item.type.charAt(0).toUpperCase() + item.type.slice(1))
                        }
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{item.teacherName || item.userName || "-"}</p>
                      {item.userRole && <p className="text-xs text-slate-500">{item.userRole}</p>}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{item.userEmail || "-"}</td>
                    <td className="py-3 px-4 text-xs font-bold">
                      {item.planType && `${item.planType} • $${item.price}`}
                      {item.amount && `$${item.amount}`}
                      {item.planTypePayment && `${item.planTypePayment}`}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {item.startDate && item.endDate && (
                        <>
                          {new Date(item.startDate).toLocaleDateString()} → {new Date(item.endDate).toLocaleDateString()}
                          {item.daysRemaining !== undefined && item.daysRemaining > 0 && (
                            <span className="ml-2 text-teal-700 font-bold">({item.daysRemaining}d)</span>
                          )}
                        </>
                      )}
                      {item.paidAt && new Date(item.paidAt).toLocaleDateString()}
                      {item.createdAt && new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {item.status && <span className={getStatusBadge(item.status, "subscription")}>{getStatusLabel(item.status)}</span>}
                      {item.paymentStatus && <span className={getStatusBadge(item.paymentStatus, "payment")}>{getStatusLabel(item.paymentStatus)}</span>}
                      {item.userStatus && <span className={getStatusBadge(item.userStatus, "user")}>{getStatusLabel(item.userStatus)}</span>}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {item.paymentMethod && <span>{lang === "ar" ? "طريقة: " : "Method: "}{item.paymentMethod}</span>}
                      {item.referenceCode && <span className="ml-2 font-mono">{item.referenceCode}</span>}
                      {item.proofUrl && <span className="ml-2 text-teal-600 hover:underline cursor-pointer">{lang === "ar" ? "إثبات" : "Proof"}</span>}
                      {item.isSearchVisible !== undefined && <span className="ml-2">{item.isSearchVisible ? "👁 مرئي" : "🚫 مخفي"}</span>}
                      {item.profileViews !== undefined && <span className="ml-2">{item.profileViews} views</span>}
                      {item.averageRating !== undefined && (item.totalReviews ?? 0) > 0 && (
                        <span className="ml-2">⭐ {item.averageRating} ({item.totalReviews})</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1 text-[11px] font-bold">
                        {item.type === "subscription" && (
                          <SetDaysControl
                            days={item.daysRemaining || 0}
                            lang={lang}
                            onSet={(days) => act(item.id, { action: "SET_DAYS", days })}
                          />
                        )}
                        {item.type === "subscription" && item.status === "ACTIVE" && (
                          <>
                            <button onClick={() => act(item.id, { action: "EXTEND", days: 15 })} className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100">+15d</button>
                            <button onClick={() => act(item.id, { action: "REDUCE_DAYS", days: 15 })} className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100">-15d</button>
                            <button onClick={() => act(item.id, { action: "CHANGE_PLAN", planType: item.planType === "MONTHLY" ? "YEARLY" : "MONTHLY" })} className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100">
                              {item.planType === "MONTHLY" ? "→ Y" : "→ M"}
                            </button>
                            <button onClick={() => act(item.id, { action: "SUSPEND" })} className="rounded-lg bg-rose-50 text-rose-700 px-2 py-1 hover:bg-rose-100">{lang === "ar" ? "إيقاف" : "Suspend"}</button>
                          </>
                        )}
                        {item.type === "subscription" && item.status !== "ACTIVE" && (
                          <button onClick={() => act(item.id, { action: "ACTIVATE" })} className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-1 hover:bg-emerald-100">{lang === "ar" ? "تفعيل" : "Activate"}</button>
                        )}
                        {item.type === "subscription" && (
                          <button onClick={() => act(item.id, { action: "RENEW", planType: item.planType })} className="rounded-lg bg-teal-700 px-2.5 py-1 text-white hover:bg-teal-800">{lang === "ar" ? "تجديد" : "Renew"}</button>
                        )}
                        {item.type === "payment" && item.paymentStatus === "PENDING" && (
                          <>
                            <button onClick={() => act(item.id, { action: "VERIFY" })} className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-1 hover:bg-emerald-100">{lang === "ar" ? "تحقق" : "Verify"}</button>
                            <button onClick={() => act(item.id, { action: "REJECT" })} className="rounded-lg bg-rose-50 text-rose-700 px-2 py-1 hover:bg-rose-100">{lang === "ar" ? "رفض" : "Reject"}</button>
                          </>
                        )}
                        {item.type === "teacher" && (
                          <>
                            <button onClick={() => act(item.id, { action: "TOGGLE_VISIBILITY" })} className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100">
                              {item.isSearchVisible ? "🚫" : "👁"}
                            </button>
                          </>
                        )}
                        {item.type === "user" && item.userRole !== "OWNER" && (
                          <>
                            <button onClick={() => act(item.id, { action: "CHANGE_ROLE", role: item.userRole === "TEACHER" ? "NORMAL_USER" : "TEACHER" })} className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100">
                              {item.userRole === "TEACHER" ? "→ مستخدم" : "→ أستاذ"}
                            </button>
                            <button onClick={() => act(item.id, { action: "SUSPEND_USER" })} className="rounded-lg bg-rose-50 text-rose-700 px-2 py-1 hover:bg-rose-100">{lang === "ar" ? "إيقاف" : "Suspend"}</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </OwnerShell>
  );
}