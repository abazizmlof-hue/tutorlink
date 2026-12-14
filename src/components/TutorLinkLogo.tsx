import React from "react";

export function TutorLinkLogo({ size = "md", dark = false }: { size?: "sm" | "md" | "lg"; dark?: boolean }) {
  const iconDim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textSize = size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconDim} inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white shadow-sm ring-1 ring-teal-500/20`}
      >
        <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5" aria-hidden="true">
          <path
            d="M16 5L4 11L16 17L28 11L16 5Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8 14V21C8 23.2 11.6 25 16 25C20.4 25 24 23.2 24 21V14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="20" r="2.5" fill="#fbbf24" />
        </svg>
      </span>
      <span className={`font-extrabold tracking-tight ${textSize} ${dark ? "text-white" : "text-slate-900"}`}>
        Tutor<span className="text-teal-600">Link</span>
      </span>
    </span>
  );
}
