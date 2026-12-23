"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Stethoscope } from "lucide-react";
import { DepartmentIcon, accentStyle } from "@/components/department-icon";
import { EmptyState, SectionHeading, Skeleton, buttonClass } from "@/components/ui";
import { api, toQuery } from "@/lib/api";
import type { Department } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";

export function DepartmentsSection() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api<{ data: Department[] }>("/doctors/departments/overview")
      .then((res) => setDepartments(res.data || []))
      .catch((err: Error) => setError(err.message || "Could not load departments."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="border-y border-border/70 bg-card/50 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading
          eyebrow="Centres of care"
          title={
            <>
              Explore care by <span className="text-primary">department</span>
            </>
          }
          subtitle="From routine check-ups to specialist follow-ups — choose a department to see verified consultants, starting fees and clinic locations."
        />

        <div className="mt-10">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-border bg-card p-5">
                  <Skeleton className="h-12 w-12 rounded-2xl" />
                  <Skeleton className="mt-4 h-4 w-28" />
                  <Skeleton className="mt-2 h-3 w-full" />
                  <Skeleton className="mt-1.5 h-3 w-2/3" />
                  <Skeleton className="mt-5 h-3 w-24" />
                </div>
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon={<Stethoscope className="h-5 w-5" />}
              title="Departments are temporarily unavailable"
              description={error}
              action={
                <button type="button" onClick={load} className={buttonClass("outline", "sm")}>
                  Try again
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {departments.map((dept) => {
                const accent = accentStyle(dept.accent);
                return (
                  <Link
                    key={dept._id}
                    href={`/specialists${toQuery({ department: dept.name })}`}
                    className={cn(
                      "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-teal-900/8",
                      accent.ring
                    )}
                  >
                    <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-br to-transparent opacity-0 transition-opacity group-hover:opacity-100", accent.glow)} aria-hidden="true" />
                    <div className="flex items-start justify-between">
                      <span className={cn("inline-flex h-12 w-12 items-center justify-center rounded-2xl", accent.tile)}>
                        <DepartmentIcon name={dept.icon} className="h-6 w-6" />
                      </span>
                      <ArrowUpRight className="h-4.5 w-4.5 text-muted-foreground/50 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-extrabold tracking-tight text-foreground">{dept.name}</h3>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                      {dept.tagline || dept.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/70 pt-3 text-xs">
                      <span className="font-bold text-foreground">
                        {dept.doctorCount ?? 0} specialist{dept.doctorCount === 1 ? "" : "s"}
                      </span>
                      {dept.minFee !== null && dept.minFee !== undefined ? (
                        <span className="text-muted-foreground">from {formatBDT(dept.minFee)}</span>
                      ) : null}
                      {dept.avgRating ? (
                        <span className="text-muted-foreground">★ {Number(dept.avgRating).toFixed(1)}</span>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <Link href="/clinics" className={buttonClass("ghost", "md")}>
            Explore clinics & departments <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
