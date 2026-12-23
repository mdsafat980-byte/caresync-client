"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  CreditCard,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from "lucide-react";
import { Avatar, Stars, buttonClass, inputClass, selectClass } from "@/components/ui";
import { api, toQuery } from "@/lib/api";
import type { Department } from "@/lib/types";
import { cn } from "@/lib/utils";

const POPULAR = ["Cardiology", "Paediatrics", "Dermatology", "Orthopaedics"];

const TRUST_POINTS = ["No waiting room", "Instant slot lock", "Secure checkout"];

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    let active = true;
    api<{ data: Department[] }>("/departments")
      .then((res) => {
        if (active) setDepartments(res.data || []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const goSearch = (event: FormEvent) => {
    event.preventDefault();
    router.push(`/specialists${toQuery({ search: query.trim(), department })}`);
  };

  return (
    <section className="mesh-bg relative overflow-hidden">
      <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" aria-hidden="true" />

      <div className="container-page relative grid items-center gap-14 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        {/* Left: message + search */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3.5 py-1.5 text-xs font-bold text-primary shadow-xs backdrop-blur dark:text-accent">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            BMDC-verified specialists · Available across Bangladesh
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.6rem]">
            Specialist care,{" "}
            <span className="relative whitespace-nowrap">
              <span className="bg-linear-to-r from-teal-600 via-emerald-600 to-teal-500 bg-clip-text text-transparent">
                without the
              </span>
            </span>{" "}
            waiting room.
          </h1>

          <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
            Find the right doctor, pick a time that fits your day, pay securely and consult online or at the clinic.
            Prescriptions, invoices and follow-ups stay organised in one patient dashboard.
          </p>

          {/* Search bar */}
          <form
            onSubmit={goSearch}
            role="search"
            className="mt-7 flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-xl shadow-teal-900/8 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="hero-search" className="sr-only">
                Search doctors, departments or symptoms
              </label>
              <input
                id="hero-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Doctor, specialty, clinic or symptom…"
                className={cn(inputClass, "h-12 border-transparent bg-transparent pl-10 shadow-none focus:ring-0")}
              />
            </div>
            <div className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
            <div className="sm:w-44">
              <label htmlFor="hero-department" className="sr-only">
                Department
              </label>
              <select
                id="hero-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={cn(selectClass, "h-12 border-transparent bg-transparent shadow-none focus:ring-0")}
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonClass("primary", "lg", "h-12 shrink-0 px-5")}>
              <Search className="h-4 w-4" aria-hidden="true" /> Search
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="font-medium text-muted-foreground">Popular:</span>
            {POPULAR.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => router.push(`/specialists${toQuery({ department: item })}`)}
                className="cursor-pointer rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary dark:hover:text-accent"
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {[
                  "https://i.pravatar.cc/80?img=32",
                  "https://i.pravatar.cc/80?img=47",
                  "https://i.pravatar.cc/80?img=12",
                  "https://i.pravatar.cc/80?img=45",
                ].map((src, i) => (
                  <Avatar key={src} src={src} name={`Patient ${i + 1}`} size="sm" className="ring-2 ring-background" />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <Stars value={5} size={13} />
                  <span className="text-sm font-extrabold text-foreground">4.9/5</span>
                </div>
                <p className="text-xs text-muted-foreground">from verified patient reviews</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                  <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-primary-soft text-primary dark:text-accent">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Right: animated booking preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: "easeOut" }}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          <div className="relative mx-auto w-full max-w-[420px]">
            {/* Back glow */}
            <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-linear-to-br from-teal-400/25 via-emerald-300/10 to-sky-400/20 blur-2xl" aria-hidden="true" />

            {/* Main card */}
            <div className="relative rounded-3xl border border-border bg-card p-5 shadow-2xl shadow-teal-900/15 sm:p-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Next available</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live slots
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-border bg-background/60 p-3.5">
                <Avatar
                  src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80"
                  name="Dr. Farhana Rahman"
                  size="lg"
                  className="rounded-2xl ring-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[15px] font-extrabold text-foreground">Dr. Farhana Rahman</p>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  </div>
                  <p className="truncate text-xs font-medium text-muted-foreground">Consultant Cardiologist · MBBS, MD</p>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-foreground">
                      <Stars value={5} size={12} /> 4.9
                    </span>
                    <span className="text-muted-foreground">· ৳1,500 / visit</span>
                  </div>
                </div>
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Pick a slot</p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {[
                  { day: "Today", time: "5:30 PM", mode: "Online" },
                  { day: "Tomorrow", time: "10:00 AM", mode: "In-person", active: true },
                  { day: "Friday", time: "7:00 PM", mode: "Online" },
                ].map((s) => (
                  <div
                    key={s.day}
                    className={cn(
                      "rounded-xl border px-2.5 py-2.5 text-center",
                      s.active
                        ? "border-primary bg-primary-soft text-primary dark:text-accent"
                        : "border-border bg-background/50 text-muted-foreground"
                    )}
                  >
                    <p className="text-[11px] font-bold">{s.day}</p>
                    <p className="mt-0.5 text-[13px] font-extrabold text-foreground">{s.time}</p>
                    <p className="text-[10px] font-semibold">{s.mode}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-80">Total payable</p>
                  <p className="text-lg font-extrabold leading-tight">৳1,500</p>
                </div>
                <Link
                  href="/specialists"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-bold transition-colors hover:bg-white/25"
                >
                  Book appointment <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Floating card: slot reserved */}
            <motion.div
              animate={{ y: [0, -9, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-3 -top-5 flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 shadow-xl shadow-teal-900/10 sm:-left-8"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-foreground">Slot reserved</p>
                <p className="text-[11px] text-muted-foreground">No one else can double-book it</p>
              </div>
            </motion.div>

            {/* Floating card: payment secured */}
            <motion.div
              animate={{ y: [0, 9, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              className="absolute -bottom-6 -right-2 flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 shadow-xl shadow-teal-900/10 sm:-right-6"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-300">
                <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-foreground">Payment secured</p>
                <p className="text-[11px] text-muted-foreground">SSLCommerz protected checkout</p>
              </div>
            </motion.div>

            {/* Floating card: AI triage */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
              className="absolute -right-3 top-[38%] hidden items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 shadow-xl shadow-teal-900/10 xl:flex"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-foreground">AI triage</p>
                <p className="text-[10px] text-muted-foreground">Cardiology suggested</p>
              </div>
            </motion.div>
          </div>

          {/* Mini feature strip under the card */}
          <div className="mx-auto mt-12 grid max-w-[420px] grid-cols-3 gap-2.5">
            {[
              { icon: Stethoscope, label: "Verified doctors" },
              { icon: Video, label: "Online & in-person" },
              { icon: FileText, label: "Digital prescription" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card/70 px-2 py-3 text-center backdrop-blur">
                <item.icon className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
                <span className="text-[11px] font-bold text-foreground/85">{item.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
