"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CreditCard,
  FileText,
  Search,
  Video,
  type LucideIcon,
} from "lucide-react";
import { SectionHeading, buttonClass } from "@/components/ui";
import { HOW_IT_WORKS_STEPS } from "@/lib/content";

const STEP_ICONS: Record<string, LucideIcon> = {
  Search,
  CalendarClock,
  CreditCard,
  Video,
};

const STEP_ACCENTS = [
  "bg-teal-500/12 text-teal-600 dark:text-teal-300",
  "bg-sky-500/12 text-sky-600 dark:text-sky-300",
  "bg-violet-500/12 text-violet-600 dark:text-violet-300",
  "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
];

export function WorkflowSection() {
  return (
    <section className="relative overflow-hidden py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading
          eyebrow="How CareSync works"
          title={
            <>
              Four simple steps from <span className="text-primary">symptom to solution</span>
            </>
          }
          subtitle="No paperwork, no phone queues and no double bookings. Here is exactly what happens when you book through CareSync."
        />

        <div className="relative mt-12">
          <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-7 hidden h-0.5 bg-linear-to-r from-teal-400/50 via-sky-400/50 to-emerald-400/50 lg:block" aria-hidden="true" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[step.icon] || Search;
              return (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                  className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(11,36,34,0.04)]"
                >
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl ${STEP_ACCENTS[index % STEP_ACCENTS.length]}`}>
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="text-4xl font-extrabold tracking-tighter text-foreground/10" aria-hidden="true">
                      {step.step}
                    </span>
                  </div>
                  <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">{step.subtitle}</p>
                  <h3 className="mt-1 text-lg font-extrabold tracking-tight text-foreground">{step.title}</h3>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted-foreground">{step.detail}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-border/70 pt-4">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-xs font-medium text-foreground/80">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/specialists" className={buttonClass("primary", "lg")}>
            <CalendarDays className="h-4.5 w-4.5" aria-hidden="true" /> Book your first appointment
          </Link>
          <Link href="/how-it-works" className={buttonClass("outline", "lg")}>
            <FileText className="h-4.5 w-4.5" aria-hidden="true" /> Read the full patient guide
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
