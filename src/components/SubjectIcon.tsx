import {
  Atom,
  BookOpen,
  Briefcase,
  Calculator,
  ChartLine,
  Compass,
  Cpu,
  Dumbbell,
  FlaskConical,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Languages,
  Laptop,
  Lightbulb,
  Microscope,
  MoonStar,
  Music,
  Palette,
  Scale,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface SubjectVisual {
  Icon: LucideIcon;
  box: string;
  card: string;
  label: string;
}

const SLUG_VISUALS: Record<string, SubjectVisual> = {
  mathematics: {
    Icon: Calculator,
    box: "bg-indigo-50 text-indigo-600 ring-indigo-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600",
    card: "border-indigo-100 bg-indigo-50/40 hover:border-indigo-300 hover:bg-indigo-50",
    label: "group-hover:text-indigo-800",
  },
  physics: {
    Icon: Atom,
    box: "bg-violet-50 text-violet-600 ring-violet-100 group-hover:bg-violet-600 group-hover:text-white group-hover:ring-violet-600",
    card: "border-violet-100 bg-violet-50/40 hover:border-violet-300 hover:bg-violet-50",
    label: "group-hover:text-violet-800",
  },
  "natural-sciences": {
    Icon: Microscope,
    box: "bg-emerald-50 text-emerald-600 ring-emerald-100 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600",
    card: "border-emerald-100 bg-emerald-50/40 hover:border-emerald-300 hover:bg-emerald-50",
    label: "group-hover:text-emerald-800",
  },
  arabic: {
    Icon: BookOpen,
    box: "bg-amber-50 text-amber-600 ring-amber-100 group-hover:bg-amber-500 group-hover:text-white group-hover:ring-amber-500",
    card: "border-amber-100 bg-amber-50/40 hover:border-amber-300 hover:bg-amber-50",
    label: "group-hover:text-amber-800",
  },
  french: {
    Icon: Languages,
    box: "bg-rose-50 text-rose-600 ring-rose-100 group-hover:bg-rose-600 group-hover:text-white group-hover:ring-rose-600",
    card: "border-rose-100 bg-rose-50/40 hover:border-rose-300 hover:bg-rose-50",
    label: "group-hover:text-rose-800",
  },
  english: {
    Icon: Globe,
    box: "bg-sky-50 text-sky-600 ring-sky-100 group-hover:bg-sky-600 group-hover:text-white group-hover:ring-sky-600",
    card: "border-sky-100 bg-sky-50/40 hover:border-sky-300 hover:bg-sky-50",
    label: "group-hover:text-sky-800",
  },
  "history-geography": {
    Icon: Compass,
    box: "bg-orange-50 text-orange-600 ring-orange-100 group-hover:bg-orange-500 group-hover:text-white group-hover:ring-orange-500",
    card: "border-orange-100 bg-orange-50/40 hover:border-orange-300 hover:bg-orange-50",
    label: "group-hover:text-orange-800",
  },
  "islamic-education": {
    Icon: MoonStar,
    box: "bg-teal-50 text-teal-600 ring-teal-100 group-hover:bg-teal-600 group-hover:text-white group-hover:ring-teal-600",
    card: "border-teal-100 bg-teal-50/40 hover:border-teal-300 hover:bg-teal-50",
    label: "group-hover:text-teal-800",
  },
  philosophy: {
    Icon: Lightbulb,
    box: "bg-fuchsia-50 text-fuchsia-600 ring-fuchsia-100 group-hover:bg-fuchsia-600 group-hover:text-white group-hover:ring-fuchsia-600",
    card: "border-fuchsia-100 bg-fuchsia-50/40 hover:border-fuchsia-300 hover:bg-fuchsia-50",
    label: "group-hover:text-fuchsia-800",
  },
  "computer-science": {
    Icon: Laptop,
    box: "bg-cyan-50 text-cyan-600 ring-cyan-100 group-hover:bg-cyan-600 group-hover:text-white group-hover:ring-cyan-600",
    card: "border-cyan-100 bg-cyan-50/40 hover:border-cyan-300 hover:bg-cyan-50",
    label: "group-hover:text-cyan-800",
  },
  economics: {
    Icon: ChartLine,
    box: "bg-blue-50 text-blue-600 ring-blue-100 group-hover:bg-blue-600 group-hover:text-white group-hover:ring-blue-600",
    card: "border-blue-100 bg-blue-50/40 hover:border-blue-300 hover:bg-blue-50",
    label: "group-hover:text-blue-800",
  },
  law: {
    Icon: Scale,
    box: "bg-stone-50 text-stone-600 ring-stone-200 group-hover:bg-stone-600 group-hover:text-white group-hover:ring-stone-600",
    card: "border-stone-200 bg-stone-50/60 hover:border-stone-300 hover:bg-stone-100",
    label: "group-hover:text-stone-800",
  },
  art: {
    Icon: Palette,
    box: "bg-pink-50 text-pink-600 ring-pink-100 group-hover:bg-pink-600 group-hover:text-white group-hover:ring-pink-600",
    card: "border-pink-100 bg-pink-50/40 hover:border-pink-300 hover:bg-pink-50",
    label: "group-hover:text-pink-800",
  },
  music: {
    Icon: Music,
    box: "bg-purple-50 text-purple-600 ring-purple-100 group-hover:bg-purple-600 group-hover:text-white group-hover:ring-purple-600",
    card: "border-purple-100 bg-purple-50/40 hover:border-purple-300 hover:bg-purple-50",
    label: "group-hover:text-purple-800",
  },
  sport: {
    Icon: Dumbbell,
    box: "bg-lime-50 text-lime-700 ring-lime-100 group-hover:bg-lime-600 group-hover:text-white group-hover:ring-lime-600",
    card: "border-lime-100 bg-lime-50/40 hover:border-lime-300 hover:bg-lime-50",
    label: "group-hover:text-lime-800",
  },
  health: {
    Icon: HeartPulse,
    box: "bg-red-50 text-red-600 ring-red-100 group-hover:bg-red-600 group-hover:text-white group-hover:ring-red-600",
    card: "border-red-100 bg-red-50/40 hover:border-red-300 hover:bg-red-50",
    label: "group-hover:text-red-800",
  },
  civic: {
    Icon: Landmark,
    box: "bg-yellow-50 text-yellow-700 ring-yellow-100 group-hover:bg-yellow-500 group-hover:text-white group-hover:ring-yellow-500",
    card: "border-yellow-100 bg-yellow-50/40 hover:border-yellow-300 hover:bg-yellow-50",
    label: "group-hover:text-yellow-800",
  },
  technology: {
    Icon: Wrench,
    box: "bg-slate-50 text-slate-600 ring-slate-200 group-hover:bg-slate-700 group-hover:text-white group-hover:ring-slate-700",
    card: "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-100",
    label: "group-hover:text-slate-800",
  },
  "economics-manage": {
    Icon: Briefcase,
    box: "bg-blue-50 text-blue-600 ring-blue-100 group-hover:bg-blue-600 group-hover:text-white group-hover:ring-blue-600",
    card: "border-blue-100 bg-blue-50/40 hover:border-blue-300 hover:bg-blue-50",
    label: "group-hover:text-blue-800",
  },
};

const ICON_BY_NAME: Record<string, LucideIcon> = {
  Calculator,
  Atom,
  Microscope,
  BookOpen,
  Languages,
  Globe,
  Compass,
  MoonStar,
  Lightbulb,
  Laptop,
  FlaskConical,
  Cpu,
  Music,
  Palette,
  Dumbbell,
  Briefcase,
  HeartPulse,
  Wrench,
  Landmark,
  Scale,
  ChartLine,
  GraduationCap,
};

// Distinct fallback tiles for any subject that is not mapped by slug.
const FALLBACK_VISUALS: SubjectVisual[] = [
  {
    Icon: Calculator,
    box: "bg-indigo-50 text-indigo-600 ring-indigo-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600",
    card: "border-indigo-100 bg-indigo-50/40 hover:border-indigo-300 hover:bg-indigo-50",
    label: "group-hover:text-indigo-800",
  },
  {
    Icon: FlaskConical,
    box: "bg-violet-50 text-violet-600 ring-violet-100 group-hover:bg-violet-600 group-hover:text-white group-hover:ring-violet-600",
    card: "border-violet-100 bg-violet-50/40 hover:border-violet-300 hover:bg-violet-50",
    label: "group-hover:text-violet-800",
  },
  {
    Icon: BookOpen,
    box: "bg-amber-50 text-amber-600 ring-amber-100 group-hover:bg-amber-500 group-hover:text-white group-hover:ring-amber-500",
    card: "border-amber-100 bg-amber-50/40 hover:border-amber-300 hover:bg-amber-50",
    label: "group-hover:text-amber-800",
  },
  {
    Icon: Languages,
    box: "bg-rose-50 text-rose-600 ring-rose-100 group-hover:bg-rose-600 group-hover:text-white group-hover:ring-rose-600",
    card: "border-rose-100 bg-rose-50/40 hover:border-rose-300 hover:bg-rose-50",
    label: "group-hover:text-rose-800",
  },
  {
    Icon: Globe,
    box: "bg-sky-50 text-sky-600 ring-sky-100 group-hover:bg-sky-600 group-hover:text-white group-hover:ring-sky-600",
    card: "border-sky-100 bg-sky-50/40 hover:border-sky-300 hover:bg-sky-50",
    label: "group-hover:text-sky-800",
  },
  {
    Icon: Compass,
    box: "bg-orange-50 text-orange-600 ring-orange-100 group-hover:bg-orange-500 group-hover:text-white group-hover:ring-orange-500",
    card: "border-orange-100 bg-orange-50/40 hover:border-orange-300 hover:bg-orange-50",
    label: "group-hover:text-orange-800",
  },
  {
    Icon: MoonStar,
    box: "bg-teal-50 text-teal-600 ring-teal-100 group-hover:bg-teal-600 group-hover:text-white group-hover:ring-teal-600",
    card: "border-teal-100 bg-teal-50/40 hover:border-teal-300 hover:bg-teal-50",
    label: "group-hover:text-teal-800",
  },
  {
    Icon: Lightbulb,
    box: "bg-fuchsia-50 text-fuchsia-600 ring-fuchsia-100 group-hover:bg-fuchsia-600 group-hover:text-white group-hover:ring-fuchsia-600",
    card: "border-fuchsia-100 bg-fuchsia-50/40 hover:border-fuchsia-300 hover:bg-fuchsia-50",
    label: "group-hover:text-fuchsia-800",
  },
  {
    Icon: Cpu,
    box: "bg-cyan-50 text-cyan-600 ring-cyan-100 group-hover:bg-cyan-600 group-hover:text-white group-hover:ring-cyan-600",
    card: "border-cyan-100 bg-cyan-50/40 hover:border-cyan-300 hover:bg-cyan-50",
    label: "group-hover:text-cyan-800",
  },
  {
    Icon: GraduationCap,
    box: "bg-emerald-50 text-emerald-600 ring-emerald-100 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600",
    card: "border-emerald-100 bg-emerald-50/40 hover:border-emerald-300 hover:bg-emerald-50",
    label: "group-hover:text-emerald-800",
  },
];

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getSubjectVisual(subject: {
  slug?: string | null;
  icon?: string | null;
  nameEn?: string | null;
}): SubjectVisual {
  const slug = (subject.slug || subject.nameEn || "").toLowerCase().trim();
  const mapped = SLUG_VISUALS[slug];
  if (mapped) return mapped;

  // Unknown slug: keep the admin-chosen icon name if we know it, and pick a
  // color/icon slot from the slug so different subjects still look different.
  const slot = FALLBACK_VISUALS[hashString(slug || "subject") % FALLBACK_VISUALS.length];
  const namedIcon = subject.icon ? ICON_BY_NAME[subject.icon] : undefined;
  return namedIcon ? { ...slot, Icon: namedIcon } : slot;
}
