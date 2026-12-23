"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  ChevronRight,
  HeartHandshake,
  LockKeyhole,
  ReceiptText,
  ShieldCheck,
  Siren,
  Sparkles,
  Star,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Avatar, Card, SectionHeading, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { CLINICAL_STANDARDS, PARTNER_CENTRES, TEAM_MEMBERS } from "@/lib/content";
import type { PublicStats } from "@/lib/types";

const STANDARD_ICONS: Record<string, LucideIcon> = {
  ShieldCheck,
  BookOpenCheck,
  Siren,
  ReceiptText,
  LockKeyhole,
  Star,
};

const FALLBACK_STATS: PublicStats = {
  verifiedSpecialists: 12,
  consultations: 10000,
  satisfaction: 98.4,
  departments: 8,
  averageRating: 4.9,
  reviewsCount: 0,
};

const VALUES = [
  {
    icon: Target,
    title: "Clarity over complexity",
    detail: "Fees, chamber addresses, slot times and doctor credentials are shown upfront — no hidden charges or vague waiting times.",
  },
  {
    icon: HeartHandshake,
    title: "Patient-first, always",
    detail: "From transparent pricing to one-tap cancellations and refund records, every feature is designed around what patients actually need.",
  },
  {
    icon: ShieldCheck,
    title: "Safety without shortcuts",
    detail: "Admin-verified specialists, collision-proof booking and emergency-aware AI guidance keep patient safety at the centre.",
  },
];

export default function AboutPage() {
  const [stats, setStats] = useState<PublicStats>(FALLBACK_STATS);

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

  return (
    <div className="flex-1">
      {/* Header */}
      <section className="mesh-bg relative overflow-hidden border-b border-border/70">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">About Us</span>
          </nav>
          <div className="mt-4 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary backdrop-blur dark:text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> About CareSync
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Healthcare in Bangladesh deserves a <span className="text-primary">calmer way</span> to find care.
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                CareSync was built to remove the friction between a patient and the right specialist: uncertain chamber
                times, repeated phone calls, unverified credentials and payments with no paper trail. We bring verified
                specialists, live schedules and secure payments into one trustworthy platform.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/specialists" className={buttonClass("primary", "lg")}>
                  Find a specialist <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/contact" className={buttonClass("outline", "lg")}>
                  Get in touch
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-2">
              {[
                { icon: ShieldCheck, value: `${stats.verifiedSpecialists}+`, label: "Verified specialists" },
                { icon: Users, value: `${Math.floor(stats.consultations / 1000)}K+`, label: "Consultations completed" },
                { icon: HeartHandshake, value: `${stats.satisfaction}%`, label: "Patient satisfaction" },
                { icon: Building2, value: `${stats.departments}`, label: "Specialist departments" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-border bg-card/85 p-4 shadow-xs backdrop-blur">
                  <item.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground">{item.value}</p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Story + values */}
      <section className="container-page py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Our story"
              title="Built for patients, designed with clinicians"
            />
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
              <p>
                Finding a trustworthy specialist outside a handful of large hospitals is still hard for families across
                Bangladesh. Patients rely on word of mouth, scattered phone numbers and long queues — while qualified
                consultants struggle to publish accurate schedules and reach the people who need them.
              </p>
              <p>
                CareSync closes that gap. Patients search verified specialists by department, city, fee and rating, see
                real availability for the next seven days and reserve a slot that is locked instantly. Specialists manage
                their own chambers and schedules, and our clinical governance team reviews every licence and certificate
                before a profile goes live.
              </p>
              <p>
                After the visit, prescriptions, consultation notes and invoices live in the patient dashboard — so
                follow-ups and insurance claims no longer depend on paper.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {VALUES.map((value) => (
              <Card key={value.title} className="flex gap-4 p-5 sm:p-6">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                  <value.icon className="h-5.5 w-5.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight text-foreground">{value.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{value.detail}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical standards */}
      <section className="border-y border-border/70 bg-card/50 py-14 sm:py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Clinical standards"
            title="The promises behind every profile"
            subtitle="These are not marketing lines — each one maps to a real check in the CareSync platform and clinical workflow."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CLINICAL_STANDARDS.map((standard) => {
              const Icon = STANDARD_ICONS[standard.icon] || ShieldCheck;
              return (
                <Card key={standard.title} className="flex h-full flex-col p-6">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                    <Icon className="h-5.5 w-5.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold tracking-tight text-foreground">{standard.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{standard.detail}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="container-page py-14 sm:py-16">
        <SectionHeading
          eyebrow="Clinical leadership"
          title="The people guiding CareSync"
          subtitle="Our clinical advisors and governance leads shape verification standards, teleconsultation protocols and patient communication."
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM_MEMBERS.map((member) => (
            <Card key={member.name} className="flex h-full flex-col overflow-hidden">
              <div className="relative h-52 overflow-hidden bg-linear-to-br from-teal-600/20 to-emerald-500/10">
                <Avatar
                  src={member.image}
                  name={member.name}
                  size="xl"
                  className="absolute inset-0 h-full w-full rounded-none text-4xl ring-0"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-extrabold tracking-tight text-foreground">{member.name}</h3>
                <p className="mt-0.5 text-xs font-bold text-primary dark:text-accent">{member.role}</p>
                <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">{member.detail}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Partner centres */}
      <section className="border-t border-border/70 bg-card/50 py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Our care network"
            title="Partner hospitals & diagnostic centres"
            subtitle="CareSync specialists consult in person at leading hospitals, diagnostic centres and specialist clinics across the country."
          />
          <div className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-2.5">
            {PARTNER_CENTRES.map((centre) => (
              <span
                key={centre}
                className="rounded-full border border-border bg-card px-4 py-2 text-[13px] font-semibold text-foreground/85 shadow-xs"
              >
                {centre}
              </span>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/clinics" className={buttonClass("outline", "md")}>
              Explore clinics &amp; departments <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-14 sm:py-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-teal-700 via-teal-800 to-emerald-900 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Join thousands of patients using CareSync</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-teal-50/85">
                Whether you are booking your first consultation or you are a specialist ready to reach more patients — we
                would love to have you with us.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={buttonClass("primary", "lg", "bg-white text-teal-800 hover:bg-teal-50")}>
                Create an account
              </Link>
              <Link href="/register?role=operator" className={buttonClass("outline", "lg", "border-white/30 bg-white/10 text-white hover:border-white/50 hover:bg-white/20")}>
                Join as a specialist
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
