"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SearchBar, MetaLevel, MetaSubject, MetaWilaya } from "@/components/SearchBar";
import { TeacherCard, TeacherCardData } from "@/components/TeacherCard";
import { useApp } from "@/components/AppProviders";
import { getSubjectVisual } from "@/components/SubjectIcon";
import { Reveal } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";
import { pickName } from "@/lib/i18n";
import {
  Award,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default function HomePage() {
  const { lang, t } = useApp();
  const [subjects, setSubjects] = useState<MetaSubject[]>([]);
  const [levels, setLevels] = useState<MetaLevel[]>([]);
  const [wilayas, setWilayas] = useState<MetaWilaya[]>([]);
  const [featuredTeachers, setFeaturedTeachers] = useState<TeacherCardData[]>([]);
  const [pricing, setPricing] = useState({ monthly: 14.99, yearly: 169.88 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [metaRes, teachersRes] = await Promise.all([
          fetch("/api/meta"),
          fetch("/api/teachers?featured=true"),
        ]);
        if (!active) return;
        if (metaRes.ok) {
          const m = await metaRes.json();
          setSubjects(m.subjects || []);
          setLevels(m.levels || []);
          setWilayas(m.wilayas || []);
          if (m.settings) {
            setPricing({
              monthly: m.settings.monthlyPrice ?? 14.99,
              yearly: m.settings.yearlyPrice ?? 169.88,
            });
          }
        }
        if (teachersRes.ok) {
          const td = await teachersRes.json();
          setFeaturedTeachers(td.teachers || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const services = [
    {
      icon: MapPin,
      titleAr: "بحث دقيق حسب الولاية والبلدية",
      titleFr: "Recherche par Wilaya et Commune",
      titleEn: "Wilaya & Commune Filtering",
      descAr: "اعثر على أقرب أستاذ إليك في جميع ولايات الجزائر الـ 58 مع دعم الدروس الحضورية أو عن بعد.",
      descFr: "Trouvez des professeurs dans les 58 wilayas, en présentiel ou en ligne.",
      descEn: "Locate tutors across all 58 Algerian wilayas for in-person or online lessons.",
    },
    {
      icon: CalendarClock,
      titleAr: "جداول حصص أسبوعية واضحة",
      titleFr: "Emplois du temps hebdomadaires",
      titleEn: "Clear Weekly Schedules",
      descAr: "اطّلع على أيام وساعات الحصص لكل مادة وسنة دراسية مع تمييز الأفواج المتاحة للتسجيل.",
      descFr: "Consultez les horaires et disponibilités réelles de chaque groupe.",
      descEn: "Inspect weekly slots per subject and school year with live seat availability.",
    },
    {
      icon: ShieldCheck,
      titleAr: "تقييمات موثوقة وخصوصية محمية",
      titleFr: "Avis vérifiés & Confidentialité",
      titleEn: "Verified Reviews & Privacy",
      descAr: "تقييمات حقيقية من التلاميذ والأولياء الذين تواصلوا مع الأستاذ، مع حماية بيانات التواصل.",
      descFr: "Des avis basés sur des échanges réels et une protection stricte des données.",
      descEn: "Reviews restricted to verified inquiries, protecting student & teacher privacy.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col page-wash">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden hero-bg text-white">
        <div className="absolute inset-0 hero-grid" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-20 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-amber-300 ring-1 ring-white/20 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {t.hero.badge}
            </span>
            <h1 className="mt-5 text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
              {t.hero.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base sm:text-lg text-teal-100/90 leading-relaxed">
              {t.hero.subtitle}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/teachers" variant="amber" size="lg">
                {t.hero.ctaSearch}
                {lang === "ar" ? <ArrowLeft className="h-4 w-4" /> : null}
              </ButtonLink>
              <ButtonLink href="/join-teacher" variant="glass" size="lg">
                <GraduationCap className="h-4 w-4" />
                {t.hero.ctaJoin}
              </ButtonLink>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="mt-10">
            <SearchBar subjects={subjects} levels={levels} wilayas={wilayas} compact />
          </Reveal>
        </div>
      </section>

      {/* Featured Teachers */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700">
              <Award className="h-4 w-4" />
              {lang === "ar" ? "نخبة المنصة" : lang === "fr" ? "Sélection" : "Top Tutors"}
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {lang === "ar"
                ? "الأساتذة المميزون"
                : lang === "fr"
                  ? "Professeurs en vedette"
                  : "Featured Teachers"}
            </h2>
          </div>
          <ButtonLink href="/teachers" variant="outline" size="sm">
            {lang === "ar" ? "عرض جميع الأساتذة" : lang === "fr" ? "Voir tous" : "Browse All"}
          </ButtonLink>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse" />
            ))}
          </div>
        ) : featuredTeachers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-slate-500">
            {t.search.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTeachers.map((teacher, i) => (
              <Reveal key={teacher.id} delay={i * 0.06}>
                <TeacherCard teacher={teacher} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Subjects */}
      <section className="border-y border-slate-200/70 bg-white/60 py-14 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {lang === "ar"
                ? "تصفح حسب المادة الدراسية"
                : lang === "fr"
                  ? "Parcourir par matière"
                  : "Browse by Subject"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {lang === "ar"
                ? "اختر المادة للعثور على الأساتذة المتخصصين في جميع الأطوار التعليمية"
                : "Select a subject to find verified tutors across all school levels"}
            </p>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {subjects.map((subject, i) => {
              const visual = getSubjectVisual(subject);
              const Icon = visual.Icon;
              return (
                <Reveal key={subject.id} delay={Math.min(i, 8) * 0.03}>
                  <Link
                    href={`/teachers?subjectId=${subject.id}`}
                    className={`group flex h-full flex-col items-center justify-center rounded-2xl border p-4 sm:p-5 text-center lift-card ${visual.card}`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 transition ${visual.box}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <span
                      className={`mt-3 text-sm font-bold text-slate-800 leading-snug transition ${visual.label}`}
                    >
                      {pickName(subject, lang)}
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Services - Bento */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <Reveal className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === "ar"
              ? "لماذا منصة TutorLink؟"
              : lang === "fr"
                ? "Pourquoi choisir TutorLink ?"
                : "Why TutorLink?"}
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {services.map((srv, idx) => {
            const Icon = srv.icon;
            const featured = idx === 0;
            return (
              <Reveal
                key={idx}
                delay={idx * 0.08}
                className={featured ? "md:col-span-2" : ""}
              >
                <div
                  className={`h-full rounded-3xl p-6 sm:p-7 glass-card lift-card ${featured ? "relative overflow-hidden" : ""}`}
                >
                  {featured && (
                    <div
                      className="pointer-events-none absolute -top-16 -end-16 h-48 w-48 rounded-full bg-teal-400/20 blur-3xl"
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="relative mt-4 text-lg font-extrabold text-slate-900">
                    {lang === "fr" ? srv.titleFr : lang === "en" ? srv.titleEn : srv.titleAr}
                  </h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-slate-600">
                    {lang === "fr" ? srv.descFr : lang === "en" ? srv.descEn : srv.descAr}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Join as a Teacher CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-8 sm:p-12 text-white shadow-xl">
            <div className="absolute inset-0 opacity-40 hero-grid" aria-hidden="true" />
            <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-2 items-center">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-300/25">
                  <Users className="h-4 w-4" />
                  {lang === "ar" ? "للأساتذة في الجزائر" : "For Teachers in Algeria"}
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  {lang === "ar"
                    ? "هل أنت أستاذ دروس خصوصية؟ انضم إلى TutorLink ووسّع دائرة تلاميذك"
                    : lang === "fr"
                      ? "Vous êtes enseignant ? Rejoignez TutorLink dès aujourd'hui"
                      : "Are You a Private Tutor? Join TutorLink Today"}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {lang === "ar"
                    ? "أنشئ ملفك الاحترافي، انشر جدول حصصك الأسبوعي، واستقبل تقديمات التلاميذ وأوليائهم مباشرة مع باقتين مرنتين."
                    : "Create your professional profile, publish your weekly class schedule, and receive student inquiries."}
                </p>
                <div className="flex flex-wrap gap-4 pt-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    {lang === "ar" ? `الشهري: $${pricing.monthly}` : `Monthly: $${pricing.monthly}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    {lang === "ar"
                      ? `السنوي: $${pricing.yearly} (توفير $10)`
                      : `Yearly: $${pricing.yearly} (Save $10)`}
                  </span>
                </div>
              </div>

              <div className="flex lg:justify-end">
                <ButtonLink href="/join-teacher" variant="amber" size="lg" className="px-8 py-4 text-base rounded-2xl">
                  <GraduationCap className="h-5 w-5" />
                  {t.nav.joinTeacher}
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </div>
  );
}
