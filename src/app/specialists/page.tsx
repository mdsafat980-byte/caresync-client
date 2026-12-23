"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { DoctorCard, DoctorCardSkeleton } from "@/components/doctor-card";
import { Button, Card, EmptyState, Field, Pagination, Select, buttonClass, inputClass } from "@/components/ui";
import { api, toQuery } from "@/lib/api";
import type { DoctorProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Filters {
  search: string;
  department: string;
  city: string;
  minFee: string;
  maxFee: string;
  minRating: string;
  sort: string;
}

interface ListMeta {
  departments: { name: string; icon: string }[];
  cities: string[];
  feeRange: { min: number; max: number };
  sort: string;
}

interface ListResponse {
  data: DoctorProfile[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
  meta: ListMeta;
}

const PAGE_SIZE = 9;

const EMPTY_FILTERS: Filters = {
  search: "",
  department: "",
  city: "",
  minFee: "",
  maxFee: "",
  minRating: "",
  sort: "rating",
};

const SORT_OPTIONS = [
  { value: "rating", label: "Top rated first" },
  { value: "experience", label: "Most experienced" },
  { value: "fee-asc", label: "Fee: low to high" },
  { value: "fee-desc", label: "Fee: high to low" },
  { value: "newest", label: "Recently joined" },
];

const FEE_PRESETS = [
  { label: "Any fee", min: "", max: "" },
  { label: "Under ৳800", min: "", max: "800" },
  { label: "৳800 – ৳1,500", min: "800", max: "1500" },
  { label: "৳1,500 – ৳2,500", min: "1500", max: "2500" },
  { label: "Above ৳2,500", min: "2500", max: "" },
];

export default function SpecialistsPage() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [minFeeInput, setMinFeeInput] = useState("");
  const [maxFeeInput, setMaxFeeInput] = useState("");
  const [page, setPage] = useState(1);
  const [ready, setReady] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [pagination, setPagination] = useState<ListResponse["pagination"]>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [meta, setMeta] = useState<ListMeta>({ departments: [], cities: [], feeRange: { min: 0, max: 5000 }, sort: "rating" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Read deep-link filters (/specialists?department=Cardiology) once on mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial: Filters = {
      search: params.get("search") || "",
      department: params.get("department") || "",
      city: params.get("city") || "",
      minFee: params.get("minFee") || "",
      maxFee: params.get("maxFee") || "",
      minRating: params.get("minRating") || "",
      sort: params.get("sort") || "rating",
    };
    setFilters(initial);
    setSearchInput(initial.search);
    setMinFeeInput(initial.minFee);
    setMaxFeeInput(initial.maxFee);
    setPage(Math.max(1, Number(params.get("page")) || 1));
    setReady(true);
  }, []);

  // Debounced keyword search
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput }));
      setPage(1);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [searchInput, ready]);

  // Debounced fee inputs
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setFilters((prev) =>
        prev.minFee === minFeeInput && prev.maxFee === maxFeeInput ? prev : { ...prev, minFee: minFeeInput, maxFee: maxFeeInput }
      );
      setPage(1);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [minFeeInput, maxFeeInput, ready]);

  // Keep the URL shareable
  useEffect(() => {
    if (!ready) return;
    const qs = toQuery({
      search: filters.search,
      department: filters.department,
      city: filters.city,
      minFee: filters.minFee,
      maxFee: filters.maxFee,
      minRating: filters.minRating,
      sort: filters.sort === "rating" ? "" : filters.sort,
      page: page > 1 ? page : "",
    });
    window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
  }, [filters, page, ready]);

  // Fetch specialists (server-side compound filter + sort + pagination)
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api<ListResponse>(
      `/doctors${toQuery({
        search: filters.search,
        department: filters.department,
        city: filters.city,
        minFee: filters.minFee,
        maxFee: filters.maxFee,
        minRating: filters.minRating,
        sort: filters.sort,
        page,
        limit: PAGE_SIZE,
      })}`,
      { signal: controller.signal }
    )
      .then((res) => {
        setDoctors(res.data || []);
        setPagination(res.pagination);
        setMeta(res.meta);
      })
      .catch((err: Error) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load specialists. Please try again.");
        setDoctors([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, page, ready, reloadKey]);

  const updateFilter = useCallback((key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearchInput("");
    setMinFeeInput("");
    setMaxFeeInput("");
    setPage(1);
  };

  const applyFeePreset = (min: string, max: string) => {
    setMinFeeInput(min);
    setMaxFeeInput(max);
    setFilters((prev) => ({ ...prev, minFee: min, maxFee: max }));
    setPage(1);
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.search) chips.push({ key: "search", label: `“${filters.search}”`, onRemove: () => { setSearchInput(""); updateFilter("search", ""); } });
    if (filters.department) chips.push({ key: "department", label: filters.department, onRemove: () => updateFilter("department", "") });
    if (filters.city) chips.push({ key: "city", label: filters.city, onRemove: () => updateFilter("city", "") });
    if (filters.minFee || filters.maxFee) {
      const label = `Fee: ${filters.minFee ? `৳${filters.minFee}` : "৳0"} – ${filters.maxFee ? `৳${filters.maxFee}` : "any"}`;
      chips.push({
        key: "fee",
        label,
        onRemove: () => {
          setMinFeeInput("");
          setMaxFeeInput("");
          setFilters((prev) => ({ ...prev, minFee: "", maxFee: "" }));
          setPage(1);
        },
      });
    }
    if (filters.minRating) chips.push({ key: "rating", label: `${filters.minRating}★ & above`, onRemove: () => updateFilter("minRating", "") });
    return chips;
  }, [filters, updateFilter]);

  const selectedFeePreset = FEE_PRESETS.find((p) => p.min === minFeeInput && p.max === maxFeeInput)?.label || "";
  const start = pagination.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, pagination.total);
  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="flex-1">
      {/* Page header */}
      <section className="mesh-bg border-b border-border/70">
        <div className="container-page py-9 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">Find Specialists</span>
          </nav>
          <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Find your <span className="text-primary">specialist</span>
              </h1>
              <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
                Search BMDC-verified consultants by department, city, fee and rating. Every profile is reviewed by our
                clinical team before it goes live.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-foreground">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> Verified patient reviews
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Clinics nationwide
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-8 sm:py-10">
        <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* ---------------- Filter sidebar ---------------- */}
          <aside className="lg:sticky lg:top-24">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-controls="specialist-filters"
              className={cn(buttonClass("outline", "md", "w-full justify-between lg:hidden"))}
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters
                {activeChips.length > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                    {activeChips.length}
                  </span>
                ) : null}
              </span>
              <ChevronRight className={cn("h-4 w-4 transition-transform", filtersOpen && "rotate-90")} aria-hidden="true" />
            </button>

            <Card className={cn("mt-3 p-5 lg:mt-0 lg:block", filtersOpen ? "block" : "hidden")} id="specialist-filters">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-sm font-extrabold text-foreground">
                  <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" /> Refine results
                </h2>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-accent dark:text-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Clear all
                  </button>
                ) : null}
              </div>

              <div className="mt-5 space-y-4">
                <Field label="Keyword" htmlFor="filter-search">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input
                      id="filter-search"
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Name, clinic, service…"
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </Field>

                <Field label="Department" htmlFor="filter-department">
                  <Select id="filter-department" value={filters.department} onChange={(e) => updateFilter("department", e.target.value)}>
                    <option value="">All departments</option>
                    {(meta.departments.length ? meta.departments.map((d) => ({ value: d.name, label: d.name })) : []).map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                    {filters.department && !meta.departments.some((d) => d.name === filters.department) ? (
                      <option value={filters.department}>{filters.department}</option>
                    ) : null}
                  </Select>
                </Field>

                <Field label="City" htmlFor="filter-city">
                  <Select id="filter-city" value={filters.city} onChange={(e) => updateFilter("city", e.target.value)}>
                    <option value="">All cities</option>
                    {meta.cities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                    {filters.city && !meta.cities.includes(filters.city) ? <option value={filters.city}>{filters.city}</option> : null}
                  </Select>
                </Field>

                <div>
                  <p className="text-[13px] font-semibold text-foreground">Consultation fee (৳)</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="filter-min-fee" className="sr-only">Minimum fee</label>
                      <input
                        id="filter-min-fee"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={minFeeInput}
                        onChange={(e) => setMinFeeInput(e.target.value.replace(/[^\d]/g, ""))}
                        placeholder="Min"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="filter-max-fee" className="sr-only">Maximum fee</label>
                      <input
                        id="filter-max-fee"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={maxFeeInput}
                        onChange={(e) => setMaxFeeInput(e.target.value.replace(/[^\d]/g, ""))}
                        placeholder="Max"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {FEE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyFeePreset(preset.min, preset.max)}
                        className={cn(
                          "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                          selectedFeePreset === preset.label
                            ? "border-primary bg-primary-soft text-primary dark:text-accent"
                            : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {filters.minFee && filters.maxFee && Number(filters.minFee) > Number(filters.maxFee) ? (
                    <p className="mt-2 text-xs font-medium text-danger">Minimum fee cannot be greater than maximum fee.</p>
                  ) : null}
                </div>

                <Field label="Patient rating" htmlFor="filter-rating">
                  <Select id="filter-rating" value={filters.minRating} onChange={(e) => updateFilter("minRating", e.target.value)}>
                    <option value="">Any rating</option>
                    <option value="4.5">4.5★ and above</option>
                    <option value="4">4.0★ and above</option>
                    <option value="3.5">3.5★ and above</option>
                  </Select>
                </Field>

                <Field label="Sort by" htmlFor="filter-sort">
                  <Select id="filter-sort" value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="mt-5 rounded-xl bg-muted/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">Tip:</span> Searching a symptom like{" "}
                <button type="button" onClick={() => setSearchInput("heart")} className="cursor-pointer font-semibold text-primary underline-offset-2 hover:underline dark:text-accent">
                  &ldquo;heart&rdquo;
                </button>{" "}
                matches specialists, services and clinics.
              </div>
            </Card>
          </aside>

          {/* ---------------- Results ---------------- */}
          <div className="min-w-0">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {loading ? (
                  "Finding specialists…"
                ) : pagination.total > 0 ? (
                  <>
                    Showing <span className="font-bold text-foreground">{start}–{end}</span> of{" "}
                    <span className="font-bold text-foreground">{pagination.total}</span> verified specialist
                    {pagination.total === 1 ? "" : "s"}
                  </>
                ) : (
                  "No specialists found"
                )}
              </p>
              <div className="flex items-center gap-2 sm:hidden">
                <label htmlFor="sort-mobile" className="text-xs font-semibold text-muted-foreground">
                  Sort
                </label>
                <Select id="sort-mobile" value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)} className="h-9 w-44 text-xs">
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              {filters.department ? (
                <button
                  type="button"
                  onClick={() => updateFilter("department", "")}
                  className="hidden cursor-pointer text-xs font-bold text-primary hover:underline sm:inline-flex sm:items-center sm:gap-1 dark:text-accent"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All departments
                </button>
              ) : null}
            </div>

            {activeChips.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Active filters:</span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary transition-colors hover:border-primary/50 dark:text-accent"
                  >
                    {chip.label}
                    <X className="h-3 w-3" aria-hidden="true" />
                    <span className="sr-only">Remove filter</span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-5">
              {loading ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <DoctorCardSkeleton key={i} />
                  ))}
                </div>
              ) : error ? (
                <EmptyState
                  icon={<RefreshCw className="h-5 w-5" />}
                  title="We couldn't load specialists"
                  description={error}
                  action={
                    <Button onClick={() => setReloadKey((k) => k + 1)}>
                      <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
                    </Button>
                  }
                />
              ) : doctors.length === 0 ? (
                <EmptyState
                  icon={<SearchX className="h-5 w-5" />}
                  title="No specialists match these filters"
                  description="Try widening your fee range, clearing the city filter or searching with fewer keywords."
                  action={
                    <Button variant="outline" onClick={clearAll}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" /> Clear all filters
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {doctors.map((doctor) => (
                      <DoctorCard key={doctor._id} doctor={doctor} />
                    ))}
                  </div>
                  <Pagination
                    className="mt-9"
                    page={page}
                    totalPages={pagination.totalPages}
                    onPage={(next) => {
                      setPage(next);
                      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </>
              )}
            </div>

            {!loading && !error && doctors.length > 0 ? (
              <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-border bg-card/60 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-extrabold text-foreground">Still unsure who to consult?</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    Describe your symptoms to the AI Health Assistant and get a department recommendation in seconds.
                  </p>
                </div>
                <Link href="/ai-assistant" className={buttonClass("soft", "md", "shrink-0")}>
                  Ask CareSync AI <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
