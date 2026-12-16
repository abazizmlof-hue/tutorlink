"use client";

import React, { useEffect, useState } from "react";

export function SetDaysControl({
  days,
  lang,
  onSet,
}: {
  days: number;
  lang: string;
  onSet: (days: number) => void | Promise<void>;
}) {
  const [value, setValue] = useState(days > 0 ? String(days) : "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue(days > 0 ? String(days) : "");
  }, [days]);

  const submit = async () => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 1 || n > 730) return;
    setSaving(true);
    try {
      await onSet(Math.round(n));
    } finally {
      setSaving(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-1">
      <input
        type="number"
        min={1}
        max={730}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={lang === "ar" ? "عدد الأيام المتبقية" : "Remaining days"}
        title={lang === "ar" ? "عدد الأيام المتبقية" : "Remaining days"}
        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
      />
      <button
        type="button"
        onClick={submit}
        disabled={saving}
        className="rounded-lg bg-slate-900 px-2 py-1 text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {saving ? "..." : lang === "ar" ? "تعيين" : "Set"}
      </button>
    </span>
  );
}
