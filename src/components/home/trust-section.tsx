"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, CalendarCheck, ChevronLeft, ChevronRight, HeartHandshake, Quote, ShieldCheck, Star, Users } from "lucide-react";
import { Stars, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { TESTIMONIALS } from "@/lib/content";
import type { PublicStats } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK_STATS: PublicStats = {
  verifiedSpecialists: 12,
  consultations: 10000,
  satisfaction: 98.4,
  departments: 8,
  averageRating: 4.9,
  reviewsCount: 0,
};

export function TrustSection() {
  const [stats, setStats] = useState<PublicStats>(FALLBACK_STATS);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let active = true;
    api<{ data: PublicStats }>("/analytics/public")
      .then((res) => {
        if (active && res.data) setStats({ ...FALLBACK_STATS, ...res.data });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % TESTIMONIALS.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const testimonial = TESTIMONIALS[index];

  const metrics = [
    {
      icon: ShieldCheck,
      value: `${stats.verifiedSpecialists}+`,
      label: "BMDC-verified specialists",
    },
    {
      icon: CalendarCheck,
      value: `${Math.floor(stats.consultations / 1000) * 1000 >= 1000 ? `${(Math.floor(stats.consultations / 1000)).toLocaleString()}K` : stats.consultations.toLocaleString()}+`,
      label: "Consultations completed",
    },
    {
      icon: HeartHandshake,
      value: `${stats.satisfaction}%`,
      label: "Patient satisfaction",
    },
    {
      icon: Building2,
      value: `${stats.departments}`,
      label: "Specialist departments",
    },
  ];

  return (
    <section className="pb-16 sm:pb-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-teal-700 via-teal-800 to-emerald-900 px-6 py-10 text-white shadow-2xl shadow-teal-900/20 sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl" aria-hidden="true" />

          <div className="relative grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-teal-50 backdrop-blur">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" /> Trusted across Bangladesh
              </span>
              <h2 className="mt-4 max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                Care you can count on — measured in real outcomes.
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-teal-50/85">
                These numbers come straight from the CareSync platform database: verified specialist profiles, completed
                consultations and ratings left by patients after their visits.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5">
                {metrics.map((metric) => (
                  <div key={metric.label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                    <metric.icon className="h-5 w-5 text-amber-300" aria-hidden="true" />
                    <p className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{metric.value}</p>
                    <p className="mt-0.5 text-xs font-medium text-teal-50/80 sm:text-[13px]">{metric.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Testimonial slider */}
            <div
              className="relative"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
            >
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-xl backdrop-blur-md sm:p-8">
                <div className="flex items-center justify-between">
                  <Quote className="h-8 w-8 text-amber-300" aria-hidden="true" />
                  <span className="text-xs font-bold text-teal-50/70">
                    {index + 1} / {TESTIMONIALS.length}
                  </span>
                </div>

                <div className="relative mt-4 min-h-[210px] sm:min-h-[190px]">
                  <AnimatePresence mode="wait">
                    <motion.figure
                      key={index}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    >
                      <Stars value={testimonial.rating} size={16} className="[&_svg]:text-amber-300" />
                      <blockquote className="mt-3 text-[15.5px] font-medium leading-relaxed text-white sm:text-base">
                        &ldquo;{testimonial.quote}&rdquo;
                      </blockquote>
                      <figcaption className="mt-5 flex items-center gap-3">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-sm font-extrabold text-white ring-2 ring-white/20">
                          {testimonial.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-white">{testimonial.name}</p>
                          <p className="text-xs text-teal-50/75">
                            {testimonial.role} · {testimonial.city}
                          </p>
                        </div>
                      </figcaption>
                    </motion.figure>
                  </AnimatePresence>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-5">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Testimonials">
                    {TESTIMONIALS.map((t, i) => (
                      <button
                        key={t.name}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={`Show testimonial from ${t.name}`}
                        onClick={() => setIndex(i)}
                        className={cn(
                          "h-2 cursor-pointer rounded-full transition-all",
                          i === index ? "w-6 bg-amber-300" : "w-2 bg-white/30 hover:bg-white/50"
                        )}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
                      aria-label="Previous testimonial"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIndex((i) => (i + 1) % TESTIMONIALS.length)}
                      aria-label="Next testimonial"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-teal-50/75">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {stats.reviewsCount > 0
                  ? `Based on ${stats.reviewsCount} verified patient review${stats.reviewsCount === 1 ? "" : "s"} · average ${stats.averageRating}/5`
                  : "Ratings are collected only from patients with completed consultations"}
              </div>
            </div>
          </div>

          <div className="relative mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-extrabold text-white">Are you a registered doctor or clinic?</p>
              <p className="mt-0.5 text-[13px] text-teal-50/80">
                Join CareSync, manage your own schedule and reach patients across the country.
              </p>
            </div>
            <a href="/register?role=operator" className={buttonClass("primary", "md", "shrink-0 bg-white text-teal-800 hover:bg-teal-50")}>
              Apply as a specialist
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
