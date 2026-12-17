"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "./AppProviders";
import { AVAILABILITY_LABELS, pickName, TEACHING_MODE_LABELS } from "@/lib/i18n";
import { getSubjectVisual } from "./SubjectIcon";
import { MapPin, Star, GraduationCap, Monitor, ArrowLeft, ArrowRight, Briefcase } from "lucide-react";

export interface TeacherCardData {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  bio: string;
  yearsOfExperience: number;
  availabilityStatus: string;
  teachingMode: string;
  isFeatured: boolean;
  averageRating: number;
  totalReviews: number;
  wilaya?: { nameAr: string; nameFr: string; nameEn: string } | null;
  commune?: { nameAr: string; nameFr: string; nameEn: string } | null;
  subjects: Array<{
    subject: { id: string; slug?: string | null; icon?: string | null; nameAr: string; nameFr: string; nameEn: string };
  }>;
  schoolYears: Array<{
    schoolYear: {
      id: string;
      nameAr: string;
      nameFr: string;
      nameEn: string;
      educationLevel?: { nameAr: string; nameFr: string; nameEn: string };
    };
  }>;
}

export function TeacherCard({ teacher }: { teacher: TeacherCardData }) {
  const { lang, t } = useApp();
  const initials = teacher.fullName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

  const rating = teacher.averageRating > 0 ? teacher.averageRating : 5;

  const availabilityColor =
    teacher.availabilityStatus === "AVAILABLE"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : teacher.availabilityStatus === "LIMITED"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-100 text-slate-600 border-slate-200";

  const uniqueLevels = Array.from(
    new Set(
      teacher.schoolYears
        .map((y) => (y.schoolYear.educationLevel ? pickName(y.schoolYear.educationLevel, lang) : ""))
        .filter(Boolean)
    )
  );

  return (
    <div className="group flex h-full flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm lift-card">
      <div>
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            {teacher.avatarUrl ? (
              <img
                src={teacher.avatarUrl}
                alt={teacher.fullName}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-teal-100"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-lg font-extrabold text-white shadow-md">
                {initials || "TL"}
              </div>
            )}
            {teacher.isFeatured && (
              <span className="absolute -top-2 -end-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-slate-900 shadow-sm">
                {lang === "ar" ? "مميز" : "Top"}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-slate-900 truncate group-hover:text-teal-700 transition">
              {teacher.fullName}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-3.5 w-3.5 ${
                      n <= Math.round(rating)
                        ? "fill-amber-400 text-amber-400"
                        : "fill-slate-200 text-slate-200"
                    }`}
                  />
                ))}
              </span>
              <span className="font-bold text-amber-600">{rating.toFixed(1)}</span>
              <span className="text-slate-400 font-normal">
                ({teacher.totalReviews} {t.search.reviewsCount})
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${availabilityColor}`}>
                {AVAILABILITY_LABELS[teacher.availabilityStatus]?.[lang] || teacher.availabilityStatus}
              </span>
              {teacher.yearsOfExperience > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-100 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                  <Briefcase className="h-3 w-3" />
                  {teacher.yearsOfExperience}+ {lang === "ar" ? "سنة" : lang === "fr" ? "ans" : "yrs"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Subjects */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {teacher.subjects.map((s) => {
            const visual = getSubjectVisual(s.subject);
            const Icon = visual.Icon;
            return (
              <span
                key={s.subject.id}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${visual.card} ${visual.label}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {pickName(s.subject, lang)}
              </span>
            );
          })}
        </div>

        {/* Levels & Years */}
        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
          {uniqueLevels.length > 0 && (
            <div className="flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="truncate">{uniqueLevels.join(" • ")}</span>
            </div>
          )}
          {teacher.schoolYears.length > 0 && (
            <p className="text-slate-500 line-clamp-1">
              {teacher.schoolYears.map((y) => pickName(y.schoolYear, lang)).join("، ")}
            </p>
          )}
          {(teacher.wilaya || teacher.commune) && (
            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
              <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
              <span>
                {teacher.wilaya ? pickName(teacher.wilaya, lang) : ""}
                {teacher.commune ? ` - ${pickName(teacher.commune, lang)}` : ""}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-slate-500">
            <Monitor className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{TEACHING_MODE_LABELS[teacher.teachingMode]?.[lang] || teacher.teachingMode}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100">
        <Link
          href={`/teachers/${teacher.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-teal-700 to-teal-600 px-4 py-2.5 text-sm font-bold text-white btn-glow hover:brightness-110 transition"
        >
          {t.search.viewProfile}
          {lang === "ar" ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
        </Link>
      </div>
    </div>
  );
}
