import {
  Accessibility,
  Activity,
  Baby,
  Bone,
  Brain,
  Dna,
  Droplets,
  Ear,
  Eye,
  Flower2,
  Footprints,
  HandHeart,
  HeartPulse,
  Microscope,
  Pill,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  TestTube,
  Thermometer,
  Wind,
  type LucideIcon,
} from "lucide-react";

/**
 * Maps department icon names stored in MongoDB (e.g. "HeartPulse") to Lucide components.
 * Falls back to a stethoscope so unknown admin-created icons still render cleanly.
 */
const ICONS: Record<string, LucideIcon> = {
  Accessibility,
  Activity,
  Baby,
  Bone,
  Brain,
  Dna,
  Droplets,
  Ear,
  Eye,
  Flower2,
  Footprints,
  HandHeart,
  HeartPulse,
  Microscope,
  Pill,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  TestTube,
  Thermometer,
  Wind,
};

export const DEPARTMENT_ICON_OPTIONS = Object.keys(ICONS);

export function DepartmentIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Stethoscope;
  return <Icon className={className} aria-hidden="true" />;
}

/** Tailwind-ready accent palettes keyed by the department accent stored in MongoDB. */
export const ACCENT_STYLES: Record<string, { tile: string; ring: string; glow: string }> = {
  rose: { tile: "bg-rose-500/12 text-rose-600 dark:text-rose-300", ring: "group-hover:border-rose-400/50", glow: "from-rose-500/10" },
  violet: { tile: "bg-violet-500/12 text-violet-600 dark:text-violet-300", ring: "group-hover:border-violet-400/50", glow: "from-violet-500/10" },
  sky: { tile: "bg-sky-500/12 text-sky-600 dark:text-sky-300", ring: "group-hover:border-sky-400/50", glow: "from-sky-500/10" },
  amber: { tile: "bg-amber-500/15 text-amber-600 dark:text-amber-300", ring: "group-hover:border-amber-400/50", glow: "from-amber-500/10" },
  emerald: { tile: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300", ring: "group-hover:border-emerald-400/50", glow: "from-emerald-500/10" },
  teal: { tile: "bg-teal-500/12 text-teal-600 dark:text-teal-300", ring: "group-hover:border-teal-400/50", glow: "from-teal-500/10" },
  indigo: { tile: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300", ring: "group-hover:border-indigo-400/50", glow: "from-indigo-500/10" },
  pink: { tile: "bg-pink-500/12 text-pink-600 dark:text-pink-300", ring: "group-hover:border-pink-400/50", glow: "from-pink-500/10" },
};

export function accentStyle(accent?: string | null) {
  return ACCENT_STYLES[accent || "teal"] || ACCENT_STYLES.teal;
}
