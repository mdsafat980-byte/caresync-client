"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  teal: "bg-teal-500/12 text-teal-600 dark:text-teal-300",
  emerald: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
  sky: "bg-sky-500/12 text-sky-600 dark:text-sky-300",
  amber: "bg-amber-500/12 text-amber-600 dark:text-amber-300",
  rose: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
  violet: "bg-violet-500/12 text-violet-600 dark:text-violet-300",
  slate: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "teal",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(11,36,34,0.04)]", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
        <span className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
  label = "Dashboard sections",
  className,
}: {
  tabs: { key: T; label: string; icon: LucideIcon; count?: number }[];
  active: T;
  onChange: (key: T) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1", className)}>
      {tabs.map(({ key, label: tabLabel, icon: Icon, count }) => {
        const selected = active === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(key)}
            className={cn(
              "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]",
              selected
                ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {tabLabel}
            {typeof count === "number" ? (
              <span
                className={cn(
                  "ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
                  selected ? "bg-white/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function DashboardHero({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(11,36,34,0.04)] sm:p-7">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-teal-500/8 via-transparent to-emerald-500/8" aria-hidden="true" />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">
            {eyebrow}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p> : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(11,36,34,0.04)] sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-foreground">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
