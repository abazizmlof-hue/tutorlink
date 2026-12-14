"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "./AppProviders";
import { TutorLinkLogo } from "./TutorLinkLogo";

export function Footer() {
  const { lang, t } = useApp();

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300 mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <TutorLinkLogo dark />
            <p className="max-w-md text-sm leading-relaxed text-slate-400">{t.tagline}</p>
            <p className="text-xs text-slate-500">
              {lang === "ar"
                ? "متوفر على الهاتف والحاسوب والتابلت — يغطي جميع ولايات الجزائر الـ 58."
                : lang === "fr"
                  ? "Accessible sur mobile, tablette et ordinateur dans les 58 wilayas d'Algérie."
                  : "Mobile-ready educational directory covering all 58 wilayas in Algeria."}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">
              {lang === "ar" ? "روابط سريعة" : lang === "fr" ? "Liens rapides" : "Quick Links"}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/teachers" className="hover:text-teal-400 transition">
                  {t.nav.search}
                </Link>
              </li>
              <li>
                <Link href="/join-teacher" className="hover:text-teal-400 transition">
                  {t.nav.joinTeacher}
                </Link>
              </li>
              <li>
                <Link href="/auth/signin" className="hover:text-teal-400 transition">
                  {t.nav.signIn}
                </Link>
              </li>
              <li>
                <Link href="/auth/signup" className="hover:text-teal-400 transition">
                  {t.nav.signUp}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">
              {lang === "ar" ? "الأطوار التعليمية" : lang === "fr" ? "Niveaux scolaires" : "Education Levels"}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>{lang === "ar" ? "التعليم الابتدائي" : "Primary School"}</li>
              <li>{lang === "ar" ? "التعليم المتوسط (BEM)" : "Middle School"}</li>
              <li>{lang === "ar" ? "التعليم الثانوي (BAC)" : "Secondary School"}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} TutorLink Algeria. All rights reserved.</p>
          <p>{lang === "ar" ? "منصة آمنة وموثوقة للأساتذة والتلاميذ وأولياء الأمور" : "Trusted Educational Platform"}</p>
        </div>
      </div>
    </footer>
  );
}
