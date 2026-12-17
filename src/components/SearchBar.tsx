"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "./AppProviders";
import { pickName } from "@/lib/i18n";
import { Search, RotateCcw } from "lucide-react";

export interface MetaSubject {
  id: string;
  slug: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  icon: string;
}

export interface MetaSchoolYear {
  id: string;
  slug: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  educationLevelId: string;
}

export interface MetaLevel {
  id: string;
  slug: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  schoolYears: MetaSchoolYear[];
}

export interface MetaCommune {
  id: string;
  wilayaId: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
}

export interface MetaWilaya {
  id: string;
  code: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  communes: MetaCommune[];
}

export interface SearchFilterValues {
  subjectId: string;
  levelId: string;
  schoolYearId: string;
  wilayaId: string;
  communeId: string;
  teachingMode: string;
  q: string;
}

export function SearchBar({
  subjects,
  levels,
  wilayas,
  initialValues,
  onSearch,
  compact = false,
}: {
  subjects: MetaSubject[];
  levels: MetaLevel[];
  wilayas: MetaWilaya[];
  initialValues?: Partial<SearchFilterValues>;
  onSearch?: (filters: SearchFilterValues) => void;
  compact?: boolean;
}) {
  const { lang, t } = useApp();
  const router = useRouter();

  const [filters, setFilters] = useState<SearchFilterValues>({
    subjectId: initialValues?.subjectId || "",
    levelId: initialValues?.levelId || "",
    schoolYearId: initialValues?.schoolYearId || "",
    wilayaId: initialValues?.wilayaId || "",
    communeId: initialValues?.communeId || "",
    teachingMode: initialValues?.teachingMode || "",
    q: initialValues?.q || "",
  });

  const availableYears = useMemo(() => {
    if (!filters.levelId) {
      return levels.flatMap((l) => l.schoolYears);
    }
    return levels.find((l) => l.id === filters.levelId)?.schoolYears || [];
  }, [levels, filters.levelId]);

  const availableCommunes = useMemo(() => {
    if (!filters.wilayaId) return [];
    return wilayas.find((w) => w.id === filters.wilayaId)?.communes || [];
  }, [wilayas, filters.wilayaId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(filters);
      return;
    }
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    router.push(`/teachers?${params.toString()}`);
  };

  const handleReset = () => {
    const empty: SearchFilterValues = {
      subjectId: "",
      levelId: "",
      schoolYearId: "",
      wilayaId: "",
      communeId: "",
      teachingMode: "",
      q: "",
    };
    setFilters(empty);
    if (onSearch) onSearch(empty);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl p-4 sm:p-6 glass-card"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {/* Subject */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">{t.search.subject}</label>
          <select
            value={filters.subjectId}
            onChange={(e) => setFilters((p) => ({ ...p, subjectId: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
          >
            <option value="">{t.search.allSubjects}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {pickName(s, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Education Level */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">{t.search.level}</label>
          <select
            value={filters.levelId}
            onChange={(e) =>
              setFilters((p) => ({ ...p, levelId: e.target.value, schoolYearId: "" }))
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
          >
            <option value="">{t.search.allLevels}</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {pickName(l, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* School Year */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">{t.search.year}</label>
          <select
            value={filters.schoolYearId}
            onChange={(e) => setFilters((p) => ({ ...p, schoolYearId: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
          >
            <option value="">{t.search.allYears}</option>
            {availableYears.map((y) => (
              <option key={y.id} value={y.id}>
                {pickName(y, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Wilaya */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">{t.search.wilaya}</label>
          <select
            value={filters.wilayaId}
            onChange={(e) =>
              setFilters((p) => ({ ...p, wilayaId: e.target.value, communeId: "" }))
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
          >
            <option value="">{t.search.allWilayas}</option>
            {wilayas.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} - {pickName(w, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Commune */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">{t.search.commune}</label>
          <select
            value={filters.communeId}
            disabled={!filters.wilayaId}
            onChange={(e) => setFilters((p) => ({ ...p, communeId: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 disabled:opacity-50 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition"
          >
            <option value="">{t.search.allCommunes}</option>
            {availableCommunes.map((c) => (
              <option key={c.id} value={c.id}>
                {pickName(c, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Keyword or Search Button */}
        <div className="flex flex-col justify-end">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-teal-700 to-teal-600 px-4 py-2.5 text-sm font-bold text-white btn-glow hover:brightness-110 transition cursor-pointer"
          >
            <Search className="h-4 w-4" />
            {t.search.searchBtn}
          </button>
        </div>
      </div>

      {!compact && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder={t.search.keywordPlaceholder}
              className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            <select
              value={filters.teachingMode}
              onChange={(e) => setFilters((p) => ({ ...p, teachingMode: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{lang === "ar" ? "كل طرق التدريس" : "All Modes"}</option>
              <option value="IN_PERSON">{lang === "ar" ? "حضوري" : "In-person"}</option>
              <option value="ONLINE">{lang === "ar" ? "عن بعد" : "Online"}</option>
              <option value="BOTH">{lang === "ar" ? "حضوري وعن بعد" : "Both"}</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.search.resetBtn}
          </button>
        </div>
      )}
    </form>
  );
}
