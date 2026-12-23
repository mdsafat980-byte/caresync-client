"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ChevronRight,
  Hospital,
  MapPin,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from "lucide-react";
import { DepartmentIcon, accentStyle } from "@/components/department-icon";
import { Badge, Button, Card, EmptyState, SectionHeading, Skeleton, buttonClass, inputClass } from "@/components/ui";
import { api, toQuery } from "@/lib/api";
import { PARTNER_CLINICS } from "@/lib/content";
import type { Department } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";

const CLINIC_CITIES = Array.from(new Set(PARTNER_CLINICS.map((c) => c.city.split("·")[0].trim())));

export default function ClinicsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clinicQuery, setClinicQuery] = useState("");
  const [clinicCity, setClinicCity] = useState("");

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

  const filteredClinics = useMemo(() => {
    const q = clinicQuery.trim().toLowerCase();
    return PARTNER_CLINICS.filter((clinic) => {
      const matchesCity = !clinicCity || clinic.city.includes(clinicCity);
      const matchesQuery =
        !q ||
        [clinic.name, clinic.type, clinic.city, clinic.address, clinic.specialties, clinic.note]
          .join(" ")
          .toLowerCase()
          .includes(q);
      return matchesCity && matchesQuery;
    });
  }, [clinicQuery, clinicCity]);

  const totalDoctors = departments.reduce((sum, d) => sum + (d.doctorCount || 0), 0);

  return (
    <div className="flex-1">
      {/* Header */}
      <section className="mesh-bg relative overflow-hidden border-b border-border/70">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">Clinics &amp; Departments</span>
          </nav>
          <div className="mt-4 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary backdrop-blur dark:text-accent">
                <Hospital className="h-3.5 w-3.5" aria-hidden="true" /> Care network
              </span>
              <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Clinics &amp; departments <span className="text-primary">under one roof</span>
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                Explore CareSync&apos;s specialist departments and the partner hospitals, diagnostic centres and clinics
                where our verified consultants see patients in person.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Departments", value: loading ? "—" : `${departments.length}` },
                { label: "Verified specialists", value: loading ? "—" : `${totalDoctors}` },
                { label: "Partner centres", value: `${PARTNER_CLINICS.length}` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-border bg-card/80 px-3 py-4 text-center backdrop-blur">
                  <p className="text-2xl font-extrabold tracking-tight text-foreground">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Departments */}
      <section className="container-page py-14">
        <SectionHeading
          align="left"
          eyebrow="Specialist departments"
          title="Choose a department to see its consultants"
          subtitle="Each department page lists verified specialists with their consultation fees, ratings and next available slots."
        />

        <div className="mt-9">
          {loading ? (
            <div className="grid gap-5 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-3.5 w-56" />
                    </div>
                  </div>
                  <Skeleton className="mt-5 h-3.5 w-full" />
                  <Skeleton className="mt-2 h-3.5 w-4/5" />
                  <div className="mt-5 flex gap-2">
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-28 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon={<Stethoscope className="h-5 w-5" />}
              title="We couldn't load the departments"
              description={error}
              action={
                <Button variant="outline" onClick={load}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {departments.map((dept) => {
                const accent = accentStyle(dept.accent);
                return (
                  <Card key={dept._id} className="group flex flex-col p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg hover:shadow-teal-900/8">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span className={cn("inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl", accent.tile)}>
                          <DepartmentIcon name={dept.icon} className="h-7 w-7" />
                        </span>
                        <div>
                          <h3 className="text-lg font-extrabold tracking-tight text-foreground">{dept.name}</h3>
                          <p className="mt-0.5 text-[13px] font-medium text-muted-foreground">{dept.tagline}</p>
                        </div>
                      </div>
                      <Badge tone="teal" className="shrink-0">
                        {dept.doctorCount ?? 0} specialist{(dept.doctorCount ?? 0) === 1 ? "" : "s"}
                      </Badge>
                    </div>

                    <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">{dept.description}</p>

                    {dept.commonConditions?.length ? (
                      <div className="mt-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Commonly treated</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {dept.commonConditions.slice(0, 5).map((condition) => (
                            <span key={condition} className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground/80">
                              {condition}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                      <div className="flex items-center gap-4 text-xs">
                        {dept.minFee !== null && dept.minFee !== undefined ? (
                          <span className="text-muted-foreground">
                            Fees from <span className="font-extrabold text-foreground">{formatBDT(dept.minFee)}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Fees shared on specialist profiles</span>
                        )}
                        {dept.avgRating ? (
                          <span className="font-bold text-foreground">★ {Number(dept.avgRating).toFixed(1)} avg rating</span>
                        ) : null}
                      </div>
                      <Link href={`/specialists${toQuery({ department: dept.name })}`} className={buttonClass("soft", "sm")}>
                        View specialists <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Partner clinics */}
      <section className="border-y border-border/70 bg-card/50 py-14">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              align="left"
              eyebrow="Partner hospitals & centres"
              title="Where our specialists see patients"
              subtitle="In-person consultations take place at these partner hospitals, diagnostic centres and specialist clinics. Always check the chamber address on your booking confirmation."
            />
            <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto">
              <div className="relative sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <label htmlFor="clinic-search" className="sr-only">Search partner centres</label>
                <input
                  id="clinic-search"
                  type="search"
                  value={clinicQuery}
                  onChange={(e) => setClinicQuery(e.target.value)}
                  placeholder="Search centre, specialty…"
                  className={cn(inputClass, "pl-9")}
                />
              </div>
              <div>
                <label htmlFor="clinic-city" className="sr-only">Filter by city</label>
                <select
                  id="clinic-city"
                  value={clinicCity}
                  onChange={(e) => setClinicCity(e.target.value)}
                  className={cn(inputClass, "cursor-pointer sm:w-40")}
                >
                  <option value="">All cities</option>
                  {CLINIC_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {(clinicQuery || clinicCity) ? (
            <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                Showing <span className="font-bold text-foreground">{filteredClinics.length}</span> of {PARTNER_CLINICS.length} centres
              </span>
              <button
                type="button"
                onClick={() => {
                  setClinicQuery("");
                  setClinicCity("");
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 font-bold text-foreground hover:border-primary/40"
              >
                <X className="h-3 w-3" aria-hidden="true" /> Clear
              </button>
            </div>
          ) : null}

          {filteredClinics.length === 0 ? (
            <EmptyState
              className="mt-8"
              icon={<Building2 className="h-5 w-5" />}
              title="No partner centres match your search"
              description="Try a different specialty, centre name or clear the city filter."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setClinicQuery("");
                    setClinicCity("");
                  }}
                >
                  Clear search
                </Button>
              }
            />
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredClinics.map((clinic) => (
                <Card key={clinic.name} className="flex h-full flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg hover:shadow-teal-900/8">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                      <Hospital className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <Badge tone="sky">{clinic.type}</Badge>
                  </div>
                  <h3 className="mt-4 text-base font-extrabold tracking-tight text-foreground">{clinic.name}</h3>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-accent">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {clinic.city}
                  </p>
                  <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{clinic.address}</p>
                  <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">Specialties:</span> {clinic.specialties}
                  </p>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">{clinic.note}</p>
                  <div className="mt-4 border-t border-border/70 pt-4">
                    <Link href={`/specialists${toQuery({ search: clinic.name })}`} className={buttonClass("outline", "sm", "w-full")}>
                      <Search className="h-3.5 w-3.5" aria-hidden="true" /> Find doctors at this centre
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-14">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-border bg-card p-7 shadow-sm sm:flex-row sm:items-center sm:p-9">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Run a clinic or specialist chamber?</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              List your chamber on CareSync, publish your own schedule and let patients book and pay online — while our
              admin team verifies every specialist before they go live.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/register?role=operator" className={buttonClass("primary", "lg")}>
              Join as a specialist <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/contact" className={buttonClass("outline", "lg")}>
              Talk to our team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
