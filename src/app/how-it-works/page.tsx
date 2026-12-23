"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  LockKeyhole,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Badge, Card, SectionHeading, buttonClass } from "@/components/ui";
import { FAQS, HOW_IT_WORKS_STEPS } from "@/lib/content";
import { cn } from "@/lib/utils";

const STEP_ICONS: Record<string, LucideIcon> = { Search, CalendarClock, CreditCard, Video };

const SAFEGUARDS = [
  {
    icon: LockKeyhole,
    title: "One slot, one patient",
    detail:
      "When you reserve a slot, the server claims it atomically. If two patients tap the same time at the same moment, only one succeeds — the other is asked to pick a different time. Double-booking is impossible.",
  },
  {
    icon: UserCheck,
    title: "Every specialist is verified",
    detail:
      "Doctors submit their BMDC registration number, licence copy and board certificates. A CareSync admin reviews the documents and approves the profile before it appears in search.",
  },
  {
    icon: ShieldCheck,
    title: "Payments you can trace",
    detail:
      "Every transaction gets a unique transaction ID and is validated before your appointment is confirmed. Your invoice with the payment reference is available to download at any time.",
  },
  {
    icon: BadgeCheck,
    title: "Private by design",
    detail:
      "Your symptoms and prescriptions are only visible to you and the specialist you book. Role-based access ensures patients, specialists and admins each see only what they should.",
  },
];

function StepVisual({ step }: { step: string }) {
  if (step === "01") {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-xs text-muted-foreground shadow-xs">
          <Search className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Cardiology · Dhaka · Under ৳2,000
        </div>
        {[
          { name: "Dr. Farhana Rahman", meta: "Square Hospital · ★ 4.9", fee: "৳1,500" },
          { name: "Dr. Imran Hossain", meta: "Evercare Hospital Dhaka · ★ 4.8", fee: "৳1,800" },
        ].map((doc) => (
          <div key={doc.name} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5 shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-[11px] font-extrabold text-primary dark:text-accent">
                {doc.name.split(" ").slice(1).map((n) => n[0]).join("")}
              </span>
              <div>
                <p className="text-xs font-extrabold text-foreground">{doc.name}</p>
                <p className="text-[11px] text-muted-foreground">{doc.meta}</p>
              </div>
            </div>
            <span className="text-xs font-extrabold text-foreground">{doc.fee}</span>
          </div>
        ))}
      </div>
    );
  }
  if (step === "02") {
    return (
      <div className="space-y-3">
        <div className="flex gap-2">
          {["Today", "Tomorrow", "Friday"].map((d, i) => (
            <span
              key={d}
              className={cn(
                "flex-1 rounded-xl border px-2 py-2 text-center text-[11px] font-bold",
                i === 1 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"
              )}
            >
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { t: "10:00 AM", m: "In-person" },
            { t: "11:30 AM", m: "Online video" },
            { t: "4:00 PM", m: "In-person" },
            { t: "5:30 PM", m: "Online video" },
          ].map((slot, i) => (
            <div
              key={slot.t}
              className={cn(
                "rounded-xl border px-3 py-2",
                i === 1 ? "border-primary bg-primary-soft" : "border-border bg-card"
              )}
            >
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                <Clock className="h-3 w-3 text-primary" aria-hidden="true" /> {slot.t}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{slot.m}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" /> Slot locked for you — no one else can reserve it
        </div>
      </div>
    );
  }
  if (step === "03") {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Consultation fee</span>
            <span className="font-extrabold text-foreground">৳1,500</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Platform booking fee</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-300">Free</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs font-bold text-foreground">Total payable</span>
            <span className="text-lg font-extrabold text-foreground">৳1,500</span>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-primary px-3.5 py-2.5 text-xs font-extrabold text-primary-foreground">
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" /> Pay securely
          </span>
          <span>SSLCommerz</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["bKash", "Nagad", "Rocket", "Visa", "Mastercard"].map((m) => (
            <span key={m} className="rounded-md border border-border bg-card px-2 py-1 text-[10px] font-bold text-muted-foreground">
              {m}
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold text-foreground">Digital prescription</p>
          <Badge tone="green">Issued</Badge>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          <span className="font-bold text-foreground">Diagnosis:</span> Primary hypertension — controlled
        </p>
        <div className="mt-2.5 space-y-1.5">
          {[
            { name: "Amlodipine 5mg", note: "1 tablet · Once daily · 30 days" },
            { name: "Losartan 50mg", note: "1 tablet · At night · 30 days" },
          ].map((med) => (
            <div key={med.name} className="flex items-center gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5">
              <Pill className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-extrabold text-foreground">{med.name}</p>
                <p className="text-[10px] text-muted-foreground">{med.note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-[11px] font-bold text-foreground shadow-xs">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Invoice &amp; prescription saved
        </span>
        <span className="text-primary dark:text-accent">Download PDF</span>
      </div>
    </div>
  );
}

export default function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="flex-1">
      {/* Header */}
      <section className="mesh-bg relative overflow-hidden border-b border-border/70">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">How It Works</span>
          </nav>
          <div className="mt-4 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary backdrop-blur dark:text-accent">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Patient guide
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              From first search to follow-up, <span className="text-primary">in four simple steps</span>
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              CareSync replaces phone queues, paper prescriptions and uncertain waiting times with a clear, transparent
              booking journey. Here is exactly how it works — and what protects you at every step.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/specialists" className={buttonClass("primary", "lg")}>
                <CalendarDays className="h-4.5 w-4.5" aria-hidden="true" /> Find a specialist
              </Link>
              <Link href="/ai-assistant" className={buttonClass("outline", "lg")}>
                <Sparkles className="h-4.5 w-4.5" aria-hidden="true" /> Not sure? Ask CareSync AI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="container-page py-14 sm:py-16">
        <div className="space-y-8">
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step.icon] || Search;
            const reversed = index % 2 === 1;
            return (
              <div
                key={step.step}
                className="grid items-center gap-8 rounded-3xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(11,36,34,0.04)] sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10"
              >
                <div className={cn(reversed && "lg:order-2")}>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                      <Icon className="h-5.5 w-5.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">
                        Step {step.step} · {step.subtitle}
                      </p>
                      <h2 className="text-2xl font-extrabold tracking-tight text-foreground">{step.title}</h2>
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{step.detail}</p>
                  <ul className="mt-5 space-y-2.5">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5 text-sm font-medium text-foreground/85">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={cn("rounded-2xl border border-border bg-muted/40 p-4 sm:p-5", reversed && "lg:order-1")}>
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">What it looks like</p>
                  <StepVisual step={step.step} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safeguards */}
      <section className="border-y border-border/70 bg-card/50 py-14 sm:py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Built to protect your booking"
            title="Safety is engineered into every step"
            subtitle="CareSync is more than a listing website. These safeguards run on the server for every booking, payment and profile."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {SAFEGUARDS.map((item) => (
              <Card key={item.title} className="flex gap-4 p-6">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                  <item.icon className="h-5.5 w-5.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-page scroll-mt-24 py-14 sm:py-16">
        <SectionHeading
          eyebrow="Frequently asked questions"
          title="Answers before you book"
          subtitle="Everything patients ask us about verification, payments, cancellations and the AI assistant."
        />
        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {FAQS.map((faq, index) => {
            const open = openFaq === index;
            return (
              <div key={faq.q} className={cn("overflow-hidden rounded-2xl border bg-card transition-colors", open ? "border-primary/35 shadow-sm" : "border-border")}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : index)}
                  aria-expanded={open}
                  aria-controls={`faq-panel-${index}`}
                  id={`faq-button-${index}`}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="flex items-start gap-3 text-[15px] font-bold text-foreground">
                    <HelpCircle className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", open ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                    {faq.q}
                  </span>
                  <ChevronDown className={cn("h-4.5 w-4.5 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180 text-primary")} aria-hidden="true" />
                </button>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-button-${index}`}
                  hidden={!open}
                  className="border-t border-border/70 px-5 pb-5 pt-4 pl-12.5 text-sm leading-relaxed text-muted-foreground"
                >
                  {faq.a}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Still have a question?{" "}
          <Link href="/contact" className="font-bold text-primary underline-offset-2 hover:underline dark:text-accent">
            Contact our support team
          </Link>{" "}
          — we reply within 24 hours.
        </p>
      </section>

      {/* CTA */}
      <section className="container-page pb-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-teal-700 via-teal-800 to-emerald-900 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ready to see a specialist?</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-teal-50/85">
                Browse verified consultants, pick a slot that suits you and get confirmation in minutes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/specialists" className={buttonClass("primary", "lg", "bg-white text-teal-800 hover:bg-teal-50")}>
                Find a specialist <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/register" className={buttonClass("outline", "lg", "border-white/30 bg-white/10 text-white hover:bg-white/20 hover:border-white/50")}>
                Create patient account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
