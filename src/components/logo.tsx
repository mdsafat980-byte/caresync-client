import Link from "next/link";
import { HeartPulse } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false, dark = false }: { className?: string; compact?: boolean; dark?: boolean }) {
  return (
    <Link href="/" aria-label="CareSync home" className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-teal-500 to-emerald-700 text-white shadow-md shadow-teal-600/25 transition-transform duration-300 group-hover:-rotate-6">
        <HeartPulse className="h-5.5 w-5.5" strokeWidth={2.3} aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-amber-400" aria-hidden="true" />
      </span>
      {!compact ? (
        <span className={cn("text-[22px] font-extrabold tracking-tight", dark ? "text-slate-900" : "text-foreground")}>
          Care<span className="text-primary dark:text-accent">Sync</span>
        </span>
      ) : null}
    </Link>
  );
}
