"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Bot, CalendarSearch, Check, Sparkles, Stethoscope } from "lucide-react";
import { buttonClass } from "@/components/ui";

const CAPABILITIES = [
  "Understands symptoms in plain language",
  "Suggests the right department and urgency",
  "Shows verified specialists you can book instantly",
  "Always tells you when to seek emergency care",
];

export function AiCta() {
  return (
    <section className="pb-16 sm:pb-24">
      <div className="container-page">
        <div className="grid overflow-hidden rounded-[2rem] border border-border bg-card shadow-xl shadow-teal-900/6 lg:grid-cols-2">
          {/* Copy */}
          <div className="relative flex flex-col justify-center p-7 sm:p-10 lg:p-12">
            <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-violet-400/15 blur-3xl" aria-hidden="true" />
            <span className="relative inline-flex w-fit items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI Health Assistant
            </span>
            <h2 className="relative mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Not sure which specialist you need?
            </h2>
            <p className="relative mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              Describe what you are feeling in your own words. CareSync&apos;s AI assistant helps you understand your
              symptoms, points you to the right department and connects you with verified specialists — in seconds.
            </p>

            <ul className="relative mt-6 space-y-2.5">
              {CAPABILITIES.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm font-medium text-foreground/85">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="relative mt-8 flex flex-wrap gap-3">
              <Link href="/ai-assistant" className={buttonClass("primary", "lg")}>
                <Bot className="h-4.5 w-4.5" aria-hidden="true" /> Ask the AI Assistant
              </Link>
              <Link href="/specialists" className={buttonClass("outline", "lg")}>
                <CalendarSearch className="h-4.5 w-4.5" aria-hidden="true" /> Browse specialists
              </Link>
            </div>

            <p className="relative mt-5 text-xs leading-relaxed text-muted-foreground">
              The assistant gives general guidance only and is not a diagnosis. In an emergency, call 999 or go to the
              nearest emergency department immediately.
            </p>
          </div>

          {/* Chat mock-up */}
          <div className="relative flex min-h-[380px] flex-col justify-center overflow-hidden bg-linear-to-br from-slate-950 via-teal-950 to-emerald-950 p-7 sm:p-10">
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-16 top-0 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl" aria-hidden="true" />

            <div className="relative mx-auto w-full max-w-sm space-y-3.5">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4 }}
                className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-teal-500 px-4 py-3 text-sm font-medium text-white shadow-lg"
              >
                I&apos;ve had a throbbing headache and dizziness for two days. Which doctor should I see?
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.25 }}
                className="max-w-[92%] rounded-2xl rounded-bl-md border border-white/10 bg-white/10 px-4 py-3.5 text-sm leading-relaxed text-teal-50 shadow-lg backdrop-blur"
              >
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-teal-300">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" /> CareSync AI
                </div>
                Headaches with dizziness are best evaluated by a <span className="font-bold text-white">Neurologist</span>.
                If this is new or worsening, book a consultation within 24–48 hours. Seek emergency care right away if
                you notice weakness, slurred speech or vision loss.
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.5 }}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-3 shadow-lg backdrop-blur"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/20 text-teal-200">
                  <Stethoscope className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">Recommended department</p>
                  <p className="truncate text-sm font-extrabold text-white">Neurology · 2 verified specialists</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
