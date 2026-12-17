"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "amber" | "outline" | "ghost" | "glass";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "btn-glow bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-700 text-white hover:brightness-110",
  amber:
    "bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-slate-900 shadow-[0_10px_30px_-12px_rgba(245,158,11,0.7)] hover:brightness-105",
  outline:
    "border border-slate-200 bg-white/80 text-slate-700 hover:border-teal-300 hover:text-teal-700 dark:border-[#2a3d5c] dark:bg-[#16243b] dark:text-slate-200",
  ghost: "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#1b2c47]",
  glass:
    "border border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-xs rounded-xl gap-1.5",
  md: "h-11 px-5 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-sm sm:text-base rounded-2xl gap-2",
};

const BASE =
  "inline-flex items-center justify-center font-bold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 cursor-pointer";

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}
