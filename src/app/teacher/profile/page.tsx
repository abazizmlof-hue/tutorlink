"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { TeacherShell } from "@/components/TeacherShell";
import { useApp } from "@/components/AppProviders";
import { MetaLevel, MetaSubject, MetaWilaya } from "@/components/SearchBar";
import { pickName } from "@/lib/i18n";
import { Save, Upload, Plus, Trash2, Edit2, BookOpen } from "lucide-react";
import { compressImage } from "@/lib/image-compress";
import { isSubjectAllowedForLevel } from "@/lib/subject-levels";

interface SuggestedTopic {
  id: string;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  descriptionAr?: string | null;
  descriptionFr?: string | null;
  descriptionEn?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdBy: string;
}

export default function TeacherProfileManagePage() {
  const { lang, notifySuccess, notifyError } = useApp();
  const [hasActive, setHasActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [subjects, setSubjects] = useState<MetaSubject[]>([]);
  const [levels, setLevels] = useState<MetaLevel[]>([]);
  const [wilayas, setWilayas] = useState<MetaWilaya[]>([]);

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [teachingLocationDesc, setTeachingLocationDesc] = useState("");
  const [approximateAddress, setApproximateAddress] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [showPhonePublicly, setShowPhonePublicly] = useState(true);
  const [showExactLocation, setShowExactLocation] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState("AVAILABLE");
  const [teachingMode, setTeachingMode] = useState("IN_PERSON");
  const [lessonTypes, setLessonTypes] = useState("BOTH");
  const [wilayaId, setWilayaId] = useState("");
  const [communeId, setCommuneId] = useState("");
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [schoolYearIds, setSchoolYearIds] = useState<string[]>([]);
  const [editSubjects, setEditSubjects] = useState(false);
  const [editLevels, setEditLevels] = useState(false);
  const [editLocation, setEditLocation] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // Suggested topics state
  const [suggestedTopics, setSuggestedTopics] = useState<SuggestedTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [editingTopic, setEditingTopic] = useState<SuggestedTopic | null>(null);
  const [topicTitleAr, setTopicTitleAr] = useState("");
  const [topicTitleFr, setTopicTitleFr] = useState("");
  const [topicTitleEn, setTopicTitleEn] = useState("");
  const [topicDescAr, setTopicDescAr] = useState("");
  const [topicDescFr, setTopicDescFr] = useState("");
  const [topicDescEn, setTopicDescEn] = useState("");
  const [savingTopic, setSavingTopic] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/meta").then((r) => r.json()),
      fetch("/api/teacher/profile", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([m, p]) => {
        setSubjects(m.subjects || []);
        setLevels(m.levels || []);
        setWilayas(m.wilayas || []);
        if (p.subscriptionSummary) setHasActive(p.subscriptionSummary.hasActive);
        if (p.profile) {
          const prof = p.profile;
          setFullName(prof.fullName || "");
          setBio(prof.bio || "");
          setPhone(prof.phone || "");
          setContactEmail(prof.contactEmail || "");
          setWhatsapp(prof.whatsapp || "");
          setFacebookUrl(prof.facebookUrl || "");
          setTeachingLocationDesc(prof.teachingLocationDesc || "");
          setApproximateAddress(prof.approximateAddress || "");
          setMapUrl(prof.mapUrl || "");
          setShowPhonePublicly(Boolean(prof.showPhonePublicly));
          setShowExactLocation(Boolean(prof.showExactLocation));
          setAvailabilityStatus(prof.availabilityStatus || "AVAILABLE");
          setTeachingMode(prof.teachingMode || "IN_PERSON");
          setLessonTypes(prof.lessonTypes || "BOTH");
          setWilayaId(prof.wilayaId || "");
          setCommuneId(prof.communeId || "");
          const loadedSubjectIds: string[] = prof.subjectIds || [];
          const loadedYearIds: string[] = prof.schoolYearIds || [];
          const levelSlugByYear = new Map<string, string>();
          (m.levels || []).forEach((l: MetaLevel) =>
            l.schoolYears.forEach((y) => levelSlugByYear.set(y.id, l.slug))
          );
          const subjectById = new Map<string, MetaSubject>(
            (m.subjects || []).map((s: MetaSubject) => [s.id, s])
          );
          const cleanSubjects = loadedSubjectIds.filter((sid) => {
            const s = subjectById.get(sid);
            return (
              !s ||
              loadedYearIds.every((yid) => {
                const ls = levelSlugByYear.get(yid);
                return !ls || isSubjectAllowedForLevel(s.slug, ls);
              })
            );
          });
          const cleanYears = loadedYearIds.filter((yid) => {
            const ls = levelSlugByYear.get(yid);
            return (
              !ls ||
              cleanSubjects.every((sid) => {
                const s = subjectById.get(sid);
                return !s || isSubjectAllowedForLevel(s.slug, ls);
              })
            );
          });
          setSubjectIds(cleanSubjects);
          setSchoolYearIds(cleanYears);
          // Prefilled data from the join request/profile needs no re-selection
          setEditSubjects(cleanSubjects.length === 0);
          setEditLevels(cleanYears.length === 0);
          setEditLocation(!(prof.wilayaId && prof.communeId));
          setAvatarUrl(prof.avatarUrl || null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  // Load suggested topics
  const loadTopics = useCallback(async () => {
    setLoadingTopics(true);
    try {
      const res = await fetch("/api/teacher/suggested-topics", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSuggestedTopics(data.topics || []);
      }
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const communes = useMemo(
    () => wilayas.find((w) => w.id === wilayaId)?.communes || [],
    [wilayas, wilayaId]
  );

  const yearLevelSlug = useMemo(() => {
    const map = new Map<string, string>();
    levels.forEach((l) => l.schoolYears.forEach((y) => map.set(y.id, l.slug)));
    return map;
  }, [levels]);

  const subjectOptions = useMemo(
    () =>
      subjects.filter((s) =>
        schoolYearIds.every((yid) => {
          const ls = yearLevelSlug.get(yid);
          return !ls || isSubjectAllowedForLevel(s.slug, ls);
        })
      ),
    [subjects, schoolYearIds, yearLevelSlug]
  );

  const visibleLevels = useMemo(
    () =>
      levels.filter((l) =>
        subjectIds.every((sid) => {
          const s = subjects.find((x) => x.id === sid);
          return !s || isSubjectAllowedForLevel(s.slug, l.slug);
        })
      ),
    [levels, subjectIds, subjects]
  );

  const selectedSubjects = useMemo(
    () => subjects.filter((s) => subjectIds.includes(s.id)),
    [subjects, subjectIds]
  );

  const allSchoolYears = useMemo(
    () => levels.flatMap((l) => l.schoolYears),
    [levels]
  );

  const selectedSchoolYears = useMemo(
    () => allSchoolYears.filter((y) => schoolYearIds.includes(y.id)),
    [allSchoolYears, schoolYearIds]
  );

  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.id === wilayaId) || null,
    [wilayas, wilayaId]
  );

  const selectedCommune = useMemo(
    () => communes.find((c) => c.id === communeId) || null,
    [communes, communeId]
  );

  const toggleSubject = (subject: MetaSubject) => {
    if (subjectIds.includes(subject.id)) {
      setSubjectIds((p) => p.filter((x) => x !== subject.id));
      return;
    }
    setSubjectIds((p) => [...p, subject.id]);
    setSchoolYearIds((prev) =>
      prev.filter((yid) => {
        const ls = yearLevelSlug.get(yid);
        return !ls || isSubjectAllowedForLevel(subject.slug, ls);
      })
    );
  };

  const toggleSchoolYear = (yearId: string) => {
    if (schoolYearIds.includes(yearId)) {
      setSchoolYearIds((p) => p.filter((x) => x !== yearId));
      return;
    }
    const ls = yearLevelSlug.get(yearId);
    setSchoolYearIds((p) => [...p, yearId]);
    if (!ls) return;
    setSubjectIds((prev) =>
      prev.filter((sid) => {
        const s = subjects.find((x) => x.id === sid);
        return !s || isSubjectAllowedForLevel(s.slug, ls);
      })
    );
  };

  const handleTopicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitleAr.trim()) return;
    setSavingTopic(true);
    try {
      const url = editingTopic ? `/api/teacher/suggested-topics/${editingTopic.id}` : "/api/teacher/suggested-topics";
      const method = editingTopic ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleAr: topicTitleAr,
          titleFr: topicTitleFr || topicTitleAr,
          titleEn: topicTitleEn || topicTitleAr,
          descriptionAr: topicDescAr || undefined,
          descriptionFr: topicDescFr || undefined,
          descriptionEn: topicDescEn || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر حفظ الموضوع");
      } else {
        notifySuccess(editingTopic ? "تم تحديث الموضوع" : "تم إضافة الموضوع");
        setShowTopicForm(false);
        setEditingTopic(null);
        setTopicTitleAr("");
        setTopicTitleFr("");
        setTopicTitleEn("");
        setTopicDescAr("");
        setTopicDescFr("");
        setTopicDescEn("");
        await loadTopics();
      }
    } finally {
      setSavingTopic(false);
    }
  };

  const handleEditTopic = (topic: SuggestedTopic) => {
    setEditingTopic(topic);
    setTopicTitleAr(topic.titleAr);
    setTopicTitleFr(topic.titleFr);
    setTopicTitleEn(topic.titleEn);
    setTopicDescAr(topic.descriptionAr || "");
    setTopicDescFr(topic.descriptionFr || "");
    setTopicDescEn(topic.descriptionEn || "");
    setShowTopicForm(true);
  };

  const handleDeleteTopic = async (topicId: string) => {
    const res = await fetch(`/api/teacher/suggested-topics/${topicId}`, { method: "DELETE" });
    if (res.ok) {
      notifySuccess("تم حذف الموضوع");
      await loadTopics();
    } else {
      const data = await res.json();
      notifyError(data.error || "تعذر حذف الموضوع");
    }
  };

  const cancelTopicForm = () => {
    setShowTopicForm(false);
    setEditingTopic(null);
    setTopicTitleAr("");
    setTopicTitleFr("");
    setTopicTitleEn("");
    setTopicDescAr("");
    setTopicDescFr("");
    setTopicDescEn("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("fullName", fullName);
      fd.append("bio", bio);
      fd.append("phone", phone);
      fd.append("contactEmail", contactEmail);
      fd.append("whatsapp", whatsapp);
      fd.append("facebookUrl", facebookUrl);
      fd.append("teachingLocationDesc", teachingLocationDesc);
      fd.append("approximateAddress", approximateAddress);
      fd.append("mapUrl", mapUrl);
      fd.append("showPhonePublicly", String(showPhonePublicly));
      fd.append("showExactLocation", String(showExactLocation));
      fd.append("availabilityStatus", availabilityStatus);
      fd.append("teachingMode", teachingMode);
      fd.append("lessonTypes", lessonTypes);
      fd.append("wilayaId", wilayaId);
      fd.append("communeId", communeId);
      fd.append("subjectIds", JSON.stringify(subjectIds));
      fd.append("schoolYearIds", JSON.stringify(schoolYearIds));
      if (avatarFile) fd.append("avatarFile", avatarFile);

      const res = await fetch("/api/teacher/profile", { method: "PUT", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || "تعذر حفظ التعديلات");
      } else {
        notifySuccess(data.message || "تم حفظ التغييرات");
        if (data.profile?.avatarUrl) setAvatarUrl(data.profile.avatarUrl);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <TeacherShell hasActiveSubscription={hasActive}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        <h1 className="text-xl font-extrabold text-slate-900">
          {lang === "ar" ? "إدارة الملف الشخصي والمواد والمستويات" : "Profile, Subjects & Levels"}
        </h1>

        {loading ? (
          <p className="text-sm text-slate-500">...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Avatar & Basic */}
            <div className="flex flex-wrap items-center gap-4">
              {avatarUrl ? (
                <img src={avatarUrl} alt={fullName} className="h-20 w-20 rounded-2xl object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-700 text-xl font-bold text-white">
                  {fullName.slice(0, 2) || "TL"}
                </div>
              )}
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-100">
                <Upload className="h-4 w-4 text-teal-700" />
                <span>{avatarFile ? avatarFile.name : lang === "ar" ? "تغيير الصورة الشخصية" : "Upload photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) setAvatarFile(await compressImage(file, 512));
                  }}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "ar" ? "الاسم الكامل" : "Full Name"}
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "ar" ? "النبذة التعريفية" : "Bio"}
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>

            {/* Teaching Config */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "حالة التوفر" : "Availability"}
                </label>
                <select
                  value={availabilityStatus}
                  onChange={(e) => setAvailabilityStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="AVAILABLE">{lang === "ar" ? "متاح" : "Available"}</option>
                  <option value="LIMITED">{lang === "ar" ? "أماكن محدودة" : "Limited"}</option>
                  <option value="UNAVAILABLE">{lang === "ar" ? "غير متاح" : "Unavailable"}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "طريقة التدريس" : "Teaching Mode"}
                </label>
                <select
                  value={teachingMode}
                  onChange={(e) => setTeachingMode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="IN_PERSON">{lang === "ar" ? "حضوري" : "In-person"}</option>
                  <option value="ONLINE">{lang === "ar" ? "عن بعد" : "Online"}</option>
                  <option value="BOTH">{lang === "ar" ? "حضوري وعن بعد" : "Both"}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "نوع الدروس" : "Lesson Types"}
                </label>
                <select
                  value={lessonTypes}
                  onChange={(e) => setLessonTypes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="INDIVIDUAL">{lang === "ar" ? "فردي" : "Individual"}</option>
                  <option value="GROUP">{lang === "ar" ? "أفواج" : "Group"}</option>
                  <option value="BOTH">{lang === "ar" ? "فردي وأفواج" : "Both"}</option>
                </select>
              </div>
            </div>

            {/* Subjects */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "المواد الدراسية" : "Subjects"}
                </label>
                {subjectIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditSubjects((p) => !p)}
                    className="text-xs font-bold text-teal-700 hover:underline"
                  >
                    {editSubjects
                      ? lang === "ar"
                        ? "تم"
                        : "Done"
                      : lang === "ar"
                        ? "تعديل"
                        : "Edit"}
                  </button>
                )}
              </div>
              {!editSubjects && subjectIds.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedSubjects.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white"
                    >
                      {pickName(s, lang)}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjectOptions.map((s) => {
                    const selected = subjectIds.includes(s.id);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => toggleSubject(s)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                          selected
                            ? "bg-teal-700 text-white border-teal-700"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {pickName(s, lang)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Education Levels & School Years */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "السنوات والمستويات الدراسية" : "Education Levels & School Years"}
                </label>
                {schoolYearIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditLevels((p) => !p)}
                    className="text-xs font-bold text-teal-700 hover:underline"
                  >
                    {editLevels
                      ? lang === "ar"
                        ? "تم"
                        : "Done"
                      : lang === "ar"
                        ? "تعديل"
                        : "Edit"}
                  </button>
                )}
              </div>
              {!editLevels && schoolYearIds.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedSchoolYears.map((yr) => (
                    <span
                      key={yr.id}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {pickName(yr, lang)}
                    </span>
                  ))}
                </div>
              ) : (
                visibleLevels.map((lvl) => (
                  <div key={lvl.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-extrabold text-slate-800 mb-2">{pickName(lvl, lang)}</p>
                    <div className="flex flex-wrap gap-2">
                      {lvl.schoolYears.map((yr) => {
                        const selected = schoolYearIds.includes(yr.id);
                        return (
                          <button
                            type="button"
                            key={yr.id}
                            onClick={() => toggleSchoolYear(yr.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                              selected
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-700 border-slate-200"
                            }`}
                          >
                            {pickName(yr, lang)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Location & Privacy */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "الموقع (الولاية والبلدية)" : "Location (Wilaya & Commune)"}
                </label>
                {wilayaId && communeId && (
                  <button
                    type="button"
                    onClick={() => setEditLocation((p) => !p)}
                    className="text-xs font-bold text-teal-700 hover:underline"
                  >
                    {editLocation
                      ? lang === "ar"
                        ? "تم"
                        : "Done"
                      : lang === "ar"
                        ? "تعديل"
                        : "Edit"}
                  </button>
                )}
              </div>
              {!editLocation && wilayaId && communeId ? (
                <div className="flex flex-wrap gap-2">
                  {selectedWilaya && (
                    <span className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 border border-slate-200">
                      {selectedWilaya.code} - {pickName(selectedWilaya, lang)}
                    </span>
                  )}
                  {selectedCommune && (
                    <span className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 border border-slate-200">
                      {pickName(selectedCommune, lang)}
                    </span>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "الولاية" : "Wilaya"}
                    </label>
                    <select
                      value={wilayaId}
                      onChange={(e) => {
                        setWilayaId(e.target.value);
                        setCommuneId("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <option value="">{lang === "ar" ? "اختر الولاية" : "Select Wilaya"}</option>
                      {wilayas.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.code} - {pickName(w, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === "ar" ? "البلدية" : "Commune"}
                    </label>
                    <select
                      value={communeId}
                      disabled={!wilayaId}
                      onChange={(e) => setCommuneId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-50"
                    >
                      <option value="">{lang === "ar" ? "اختر البلدية" : "Select Commune"}</option>
                      {communes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {pickName(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "وصف مكان التدريس (مدرسة خاصة / مركز دعم)" : "Teaching Venue Description"}
                </label>
                <input
                  value={teachingLocationDesc}
                  onChange={(e) => setTeachingLocationDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "الموقع التقريبي (لا تنشر عنوان منزلك الخاص)" : "Approximate Address"}
                </label>
                <input
                  value={approximateAddress}
                  onChange={(e) => setApproximateAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "ar" ? "رابط موقعك على Google Maps" : "Your Google Maps link"}
              </label>
              <input
                dir="ltr"
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {lang === "ar"
                  ? "افتح Google Maps، اضغط على مكانك، ثم «مشاركة» وانسخ الرابط والصقه هنا. سيظهر زر «افتح الموقع» للتلاميذ. اتركه فارغاً لإخفاء الزر."
                  : "Open Google Maps, press your place, choose Share, copy the link and paste it here. A “Open location” button appears for students. Leave empty to hide it."}
              </p>
              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-bold text-teal-700 hover:underline"
                >
                  {lang === "ar" ? "تجربة الرابط" : "Test link"}
                </a>
              )}
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "رقم الهاتف" : "Phone"}
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</label>
                <input
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === "ar" ? "بريد التواصل" : "Contact Email"}
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPhonePublicly}
                  onChange={(e) => setShowPhonePublicly(e.target.checked)}
                />
                <span>{lang === "ar" ? "إظهار رقم الهاتف والبريد في الملف العام" : "Show phone & email publicly"}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showExactLocation}
                  onChange={(e) => setShowExactLocation(e.target.checked)}
                />
                <span>{lang === "ar" ? "إظهار العنوان التقريبي في الملف العام" : "Show approximate address"}</span>
              </label>
            </div>

            {/* Suggested Topics Section */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-teal-700" />
                  {lang === "ar" ? "المواضيع المقترحة للتدريس" : "Suggested Teaching Topics"}
                </h3>
                <button
                  type="button"
                  onClick={() => { setShowTopicForm(true); setEditingTopic(null); }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === "ar" ? "إضافة موضوع" : "Add Topic"}
                </button>
              </div>

              {showTopicForm && (
                <form onSubmit={handleTopicSubmit} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 mb-4">
                  <h4 className="text-sm font-bold text-slate-900">
                    {editingTopic ? (lang === "ar" ? "تعديل الموضوع" : "Edit Topic") : (lang === "ar" ? "إضافة موضوع جديد" : "Add New Topic")}
                  </h4>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "العنوان (عربي) *" : "Title (Arabic) *"}</label>
                    <input
                      required
                      value={topicTitleAr}
                      onChange={(e) => setTopicTitleAr(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "العنوان (فرنسي)" : "Title (French)"}</label>
                      <input
                        value={topicTitleFr}
                        onChange={(e) => setTopicTitleFr(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "العنوان (إنجليزي)" : "Title (English)"}</label>
                      <input
                        value={topicTitleEn}
                        onChange={(e) => setTopicTitleEn(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "الوصف (عربي)" : "Description (Arabic)"}</label>
                    <textarea
                      value={topicDescAr}
                      onChange={(e) => setTopicDescAr(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "الوصف (فرنسي)" : "Description (French)"}</label>
                      <textarea
                        value={topicDescFr}
                        onChange={(e) => setTopicDescFr(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{lang === "ar" ? "الوصف (إنجليزي)" : "Description (English)"}</label>
                      <textarea
                        value={topicDescEn}
                        onChange={(e) => setTopicDescEn(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={cancelTopicForm}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      {lang === "ar" ? "إلغاء" : "Cancel"}
                    </button>
                    <button
                      disabled={savingTopic}
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingTopic ? "..." : (lang === "ar" ? "حفظ" : "Save")}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {loadingTopics ? (
                  <div className="text-center py-4 text-slate-500">{lang === "ar" ? "جاري التحميل..." : "Loading..."}</div>
                ) : suggestedTopics.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl">
                    <p className="font-medium">{lang === "ar" ? "لا توجد مواضيع مقترحة بعد" : "No suggested topics yet"}</p>
                    <p className="text-xs mt-1">{lang === "ar" ? "أضف مواضيع لتعزيز ملفك وجذب التلاميذ" : "Add topics to enhance your profile and attract students"}</p>
                  </div>
                ) : (
                  suggestedTopics.map((topic) => (
                    <div key={topic.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900">{pickName({ nameAr: topic.titleAr, nameFr: topic.titleFr, nameEn: topic.titleEn }, lang)}</p>
                        {(topic.descriptionAr || topic.descriptionFr || topic.descriptionEn) && (
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {pickName({ nameAr: topic.descriptionAr || "", nameFr: topic.descriptionFr || "", nameEn: topic.descriptionEn || "" }, lang)}
                          </p>
                        )}
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          {topic.createdBy === "owner" ? (lang === "ar" ? "من الأونر" : "From Owner") : (lang === "ar" ? "منك" : "From You")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 sm:ml-4">
                        <button
                          onClick={() => handleEditTopic(topic)}
                          className="text-teal-600 hover:text-teal-800 text-sm font-semibold"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="text-rose-600 hover:text-rose-800 text-sm font-semibold"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <button
              disabled={saving || !hasActive}
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? "..." : lang === "ar" ? "حفظ جميع التعديلات" : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </TeacherShell>
  );
}
