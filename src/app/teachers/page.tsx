"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  SearchBar,
  SearchFilterValues,
  MetaLevel,
  MetaSubject,
  MetaWilaya,
} from "@/components/SearchBar";
import { TeacherCard, TeacherCardData } from "@/components/TeacherCard";
import { useApp } from "@/components/AppProviders";

function TeachersSearchContent() {
  const { lang, t } = useApp();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [subjects, setSubjects] = useState<MetaSubject[]>([]);
  const [levels, setLevels] = useState<MetaLevel[]>([]);
  const [wilayas, setWilayas] = useState<MetaWilaya[]>([]);
  const [teachers, setTeachers] = useState<TeacherCardData[]>([]);
  const [loading, setLoading] = useState(true);

  const initialValues: Partial<SearchFilterValues> = {
    subjectId: searchParams.get("subjectId") || "",
    levelId: searchParams.get("levelId") || "",
    schoolYearId: searchParams.get("schoolYearId") || "",
    wilayaId: searchParams.get("wilayaId") || "",
    communeId: searchParams.get("communeId") || "",
    teachingMode: searchParams.get("teachingMode") || "",
    q: searchParams.get("q") || "",
  };

  const fetchTeachers = useCallback(async (paramsString: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/teachers?${paramsString}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.teachers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((m) => {
        setSubjects(m.subjects || []);
        setLevels(m.levels || []);
        setWilayas(m.wilayas || []);
      });
  }, []);

  useEffect(() => {
    fetchTeachers(searchParams.toString());
  }, [searchParams, fetchTeachers]);

  const handleSearch = (filters: SearchFilterValues) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    router.push(`/teachers?${params.toString()}`);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">{t.search.title}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {lang === "ar"
            ? "يتم عرض الأساتذة ذوي الاشتراكات النشطة فقط لضمان جودة الخدمة"
            : "Only teachers with active verified subscriptions appear in search results."}
        </p>
      </div>

      <SearchBar
        subjects={subjects}
        levels={levels}
        wilayas={wilayas}
        initialValues={initialValues}
        onSearch={handleSearch}
      />

      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between text-sm text-slate-600 font-semibold">
          <span>
            {lang === "ar"
              ? `النتائج المتاحة: ${teachers.length} أستاذ`
              : `${teachers.length} tutors found`}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 rounded-2xl border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : teachers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-bold text-slate-700">{t.search.noResults}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {teachers.map((teacher) => (
              <TeacherCard key={teacher.id} teacher={teacher} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function TeachersPage() {
  return (
    <div className="min-h-screen flex flex-col page-wash">
      <Navbar />
      <Suspense fallback={<div className="p-12 text-center text-slate-500">جاري التحميل...</div>}>
        <TeachersSearchContent />
      </Suspense>
      <Footer />
    </div>
  );
}
