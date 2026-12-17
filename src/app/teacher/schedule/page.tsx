"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { MetaLevel, MetaSubject } from "@/components/SearchBar";
import { BOOKING_STATUS_LABELS, DAY_LABELS, DAY_ORDER, pickName } from "@/lib/i18n";
import { isSubjectAllowedForLevel } from "@/lib/subject-levels";
import { Plus, Trash2, Edit2, X, Save, Calendar, Clock, BookOpen, GraduationCap, FileText } from "lucide-react";

interface SlotItem {
  id: string;
  dayOfWeek: string;
  startTime: string;
  durationMinutes: number;
  subjectId: string;
  schoolYearId: string;
  bookingStatus: string;
  notes: string;
  subject: { id: string; nameAr: string; nameFr: string; nameEn: string };
  schoolYear: { id: string; nameAr: string; nameFr: string; nameEn: string };
}

export default function TeacherSchedulePage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [hasActive, setHasActive] = useState(true);
  const [schedules, setSchedules] = useState<SlotItem[]>([]);
  const [subjects, setSubjects] = useState<MetaSubject[]>([]);
  const [levels, setLevels] = useState<MetaLevel[]>([]);

  const [dayOfWeek, setDayOfWeek] = useState<string>("SATURDAY");
  const [startTime, setStartTime] = useState("15:30");
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [subjectId, setSubjectId] = useState("");
  const [schoolYearId, setSchoolYearId] = useState("");
  const [bookingStatus, setBookingStatus] = useState("OPEN");
  const [notes, setNotes] = useState("");

  // Edit modal state
  const [editingSlot, setEditingSlot] = useState<SlotItem | null>(null);
  const [editDayOfWeek, setEditDayOfWeek] = useState<string>("SATURDAY");
  const [editStartTime, setEditStartTime] = useState("15:30");
  const [editDurationMinutes, setEditDurationMinutes] = useState(90);
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editSchoolYearId, setEditSchoolYearId] = useState("");
  const [editBookingStatus, setEditBookingStatus] = useState("OPEN");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    const [metaRes, schedRes] = await Promise.all([
      fetch("/api/meta"),
      fetch("/api/teacher/schedule", { cache: "no-store" }),
    ]);
    if (metaRes.ok) {
      const m = await metaRes.json();
      setSubjects(m.subjects || []);
      setLevels(m.levels || []);
      if (!subjectId && m.subjects?.[0]) setSubjectId(m.subjects[0].id);
      if (!schoolYearId && m.levels?.[1]?.schoolYears?.[2]) {
        setSchoolYearId(m.levels[1].schoolYears[2].id);
      } else if (!schoolYearId && m.levels?.[0]?.schoolYears?.[0]) {
        setSchoolYearId(m.levels[0].schoolYears[0].id);
      }
    }
    if (schedRes.ok) {
      const sd = await schedRes.json();
      setSchedules(sd.schedules || []);
      if (sd.subscriptionSummary) setHasActive(sd.subscriptionSummary.hasActive);
    }
  }, [subjectId, schoolYearId]);

  useEffect(() => {
    loadData();
  }, []);

  const allYears = levels.flatMap((l) => l.schoolYears);

  const yearLevelSlug = useMemo(() => {
    const map = new Map<string, string>();
    levels.forEach((l) => l.schoolYears.forEach((y) => map.set(y.id, l.slug)));
    return map;
  }, [levels]);
  const subjectSlugById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.slug])),
    [subjects]
  );
  const isCompatible = useCallback(
    (sid: string, yid: string) => {
      const sl = subjectSlugById.get(sid);
      const yl = yearLevelSlug.get(yid);
      return !sl || !yl || isSubjectAllowedForLevel(sl, yl);
    },
    [subjectSlugById, yearLevelSlug]
  );
  const formSubjects = subjects.filter((s) => isCompatible(s.id, schoolYearId));
  const formYears = allYears.filter((y) => isCompatible(subjectId, y.id));
  const editSubjects = subjects.filter((s) => isCompatible(s.id, editSchoolYearId));
  const editYears = allYears.filter((y) => isCompatible(editSubjectId, y.id));

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    if (!isCompatible(nextSubjectId, schoolYearId)) {
      setSchoolYearId(allYears.find((y) => isCompatible(nextSubjectId, y.id))?.id || "");
    }
  };
  const handleYearChange = (nextYearId: string) => {
    setSchoolYearId(nextYearId);
    if (!isCompatible(subjectId, nextYearId)) {
      setSubjectId(subjects.find((s) => isCompatible(s.id, nextYearId))?.id || "");
    }
  };
  const handleEditSubjectChange = (nextSubjectId: string) => {
    setEditSubjectId(nextSubjectId);
    if (!isCompatible(nextSubjectId, editSchoolYearId)) {
      setEditSchoolYearId(allYears.find((y) => isCompatible(nextSubjectId, y.id))?.id || "");
    }
  };
  const handleEditYearChange = (nextYearId: string) => {
    setEditSchoolYearId(nextYearId);
    if (!isCompatible(editSubjectId, nextYearId)) {
      setEditSubjectId(subjects.find((s) => isCompatible(s.id, nextYearId))?.id || "");
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/teacher/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dayOfWeek,
        startTime,
        durationMinutes,
        subjectId,
        schoolYearId,
        bookingStatus,
        notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyError(data.error || "تعذر إضافة الحصة");
    } else {
      notifySuccess(lang === "ar" ? "تمت إضافة الحصة للجدول" : "Slot added");
      setNotes("");
      await loadData();
    }
  };

  const handleEditClick = (slot: SlotItem) => {
    setEditingSlot(slot);
    setEditDayOfWeek(slot.dayOfWeek);
    setEditStartTime(slot.startTime);
    setEditDurationMinutes(slot.durationMinutes);
    setEditSubjectId(slot.subjectId);
    setEditSchoolYearId(slot.schoolYearId);
    setEditBookingStatus(slot.bookingStatus);
    setEditNotes(slot.notes);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/teacher/schedule/${editingSlot.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayOfWeek: editDayOfWeek,
          startTime: editStartTime,
          durationMinutes: editDurationMinutes,
          subjectId: editSubjectId,
          schoolYearId: editSchoolYearId,
          bookingStatus: editBookingStatus,
          notes: editNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر تحديث الحصة");
      } else {
        notifySuccess(lang === "ar" ? "تم تحديث الحصة بنجاح" : "Slot updated");
        setEditingSlot(null);
        await loadData();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStatusChange = async (slotId: string, nextStatus: string) => {
    const res = await fetch(`/api/teacher/schedule/${slotId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingStatus: nextStatus }),
    });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم تحديث حالة الحجز للحصة" : "Updated");
      await loadData();
    } else {
      const d = await res.json();
      notifyError(d.error || "خطأ");
    }
  };

  const handleDelete = async (slotId: string) => {
    const res = await fetch(`/api/teacher/schedule/${slotId}`, { method: "DELETE" });
    if (res.ok) {
      notifySuccess(lang === "ar" ? "تم حذف الحصة" : "Deleted");
      await loadData();
    } else {
      const d = await res.json();
      notifyError(d.error || "خطأ");
    }
  };

  return (
    <TeacherShell hasActiveSubscription={hasActive}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            {lang === "ar" ? "إدارة جدول الحصص الأسبوعي" : "Weekly Schedule Management"}
          </h1>
          <p className="text-xs text-slate-500">
            {lang === "ar"
              ? "يظهر هذا الجدول مباشرة في ملفك العام، مع توضيح حالة التوفر لكل حصة (متاح للتسجيل / محدود / مكتمل)."
              : "Published directly to your public profile with explicit booking availability."}
          </p>

          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "اليوم" : "Day"}
              </label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                {DAY_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {DAY_LABELS[d][lang]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "الساعة" : "Start Time"}
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "المدة (دقيقة)" : "Duration (min)"}
              </label>
              <input
                type="number"
                min={30}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "المادة" : "Subject"}
              </label>
              <select
                required
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                {formSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {pickName(s, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "السنة الدراسية" : "School Year"}
              </label>
              <select
                required
                value={schoolYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                {formYears.map((y) => (
                  <option key={y.id} value={y.id}>
                    {pickName(y, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {lang === "ar" ? "حالة التسجيل" : "Availability"}
              </label>
              <select
                value={bookingStatus}
                onChange={(e) => setBookingStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="OPEN">{BOOKING_STATUS_LABELS.OPEN[lang]}</option>
                <option value="LIMITED">{BOOKING_STATUS_LABELS.LIMITED[lang]}</option>
                <option value="FULL">{BOOKING_STATUS_LABELS.FULL[lang]}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === "ar" ? "ملاحظات إضافية (اختياري)" : "Extra notes"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>

            <button
              disabled={!hasActive}
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {lang === "ar" ? "إضافة حصة" : "Add Slot"}
            </button>
          </form>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 overflow-x-auto dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="py-3 px-3 text-start">{lang === "ar" ? "اليوم" : "Day"}</th>
                <th className="py-3 px-3 text-start">{lang === "ar" ? "التوقيت" : "Time"}</th>
                <th className="py-3 px-3 text-start">{lang === "ar" ? "المادة" : "Subject"}</th>
                <th className="py-3 px-3 text-start">{lang === "ar" ? "السنة" : "Year"}</th>
                <th className="py-3 px-3 text-start">{lang === "ar" ? "التوفر" : "Status"}</th>
                <th className="py-3 px-3 text-start">{lang === "ar" ? "ملاحظات" : "Notes"}</th>
                <th className="py-3 px-3 text-end">{lang === "ar" ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {schedules.map((slot) => (
                <tr key={slot.id}>
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100">
                    {DAY_LABELS[slot.dayOfWeek]?.[lang]}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span dir="ltr" className="font-mono">{slot.startTime}</span>
                    <span className="text-slate-400 dark:text-slate-400">
                      {" · "}
                      {slot.durationMinutes} {lang === "ar" ? "دقيقة" : "min"}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-teal-800 dark:text-teal-300">
                    {pickName(slot.subject, lang)}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{pickName(slot.schoolYear, lang)}</td>
                  <td className="py-3 px-3">
                    <select
                      disabled={!hasActive}
                      value={slot.bookingStatus}
                      onChange={(e) => handleStatusChange(slot.id, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="OPEN">{BOOKING_STATUS_LABELS.OPEN[lang]}</option>
                      <option value="LIMITED">{BOOKING_STATUS_LABELS.LIMITED[lang]}</option>
                      <option value="FULL">{BOOKING_STATUS_LABELS.FULL[lang]}</option>
                    </select>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 max-w-[200px] truncate dark:text-slate-400">{slot.notes || "-"}</td>
                  <td className="py-3 px-3 text-end">
                    <div className="inline-flex gap-1">
                      <button
                        disabled={!hasActive}
                        onClick={() => handleEditClick(slot)}
                        className="text-teal-600 hover:text-teal-800 disabled:opacity-40"
                        title={lang === "ar" ? "تعديل" : "Edit"}
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        disabled={!hasActive}
                        onClick={() => handleDelete(slot.id)}
                        className="text-rose-600 hover:text-rose-800 disabled:opacity-40"
                        title={lang === "ar" ? "حذف" : "Delete"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Edit Modal */}
        {editingSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form onSubmit={handleSaveEdit} className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ar" ? "تعديل الحصة" : "Edit Slot"}
                </h2>
                <button type="button" onClick={() => setEditingSlot(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {lang === "ar" ? "اليوم" : "Day"}
                  </label>
                  <select
                    value={editDayOfWeek}
                    onChange={(e) => setEditDayOfWeek(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    {DAY_ORDER.map((d) => (
                      <option key={d} value={d}>
                        {DAY_LABELS[d][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {lang === "ar" ? "الساعة" : "Start Time"}
                  </label>
                  <input
                    type="time"
                    required
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {lang === "ar" ? "المدة (دقيقة)" : "Duration (min)"}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={240}
                    value={editDurationMinutes}
                    onChange={(e) => setEditDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {lang === "ar" ? "المادة" : "Subject"}
                  </label>
                  <select
                    required
                    value={editSubjectId}
                    onChange={(e) => handleEditSubjectChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    {editSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pickName(s, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {lang === "ar" ? "السنة الدراسية" : "School Year"}
                  </label>
                  <select
                    required
                    value={editSchoolYearId}
                    onChange={(e) => handleEditYearChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    {editYears.map((y) => (
                      <option key={y.id} value={y.id}>
                        {pickName(y, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {lang === "ar" ? "حالة التسجيل" : "Availability"}
                  </label>
                  <select
                    value={editBookingStatus}
                    onChange={(e) => setEditBookingStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  >
                    <option value="OPEN">{BOOKING_STATUS_LABELS.OPEN[lang]}</option>
                    <option value="LIMITED">{BOOKING_STATUS_LABELS.LIMITED[lang]}</option>
                    <option value="FULL">{BOOKING_STATUS_LABELS.FULL[lang]}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    {lang === "ar" ? "ملاحظات" : "Notes"}
                  </label>
                  <textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  disabled={savingEdit}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingEdit ? "..." : lang === "ar" ? "حفظ التغييرات" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </TeacherShell>
  );
}
