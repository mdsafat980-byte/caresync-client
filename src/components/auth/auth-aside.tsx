import Link from "next/link";
import { BadgeCheck, CalendarCheck2, HeartPulse, Quote, ShieldCheck, Video } from "lucide-react";
import { Logo } from "@/components/logo";
import { TESTIMONIALS } from "@/lib/content";

const HIGHLIGHTS = [
  { icon: BadgeCheck, title: "BMDC-verified specialists", text: "Every profile is checked by our clinical admin team before it goes live." },
  { icon: CalendarCheck2, title: "Collision-free slot booking", text: "Your reserved time is locked instantly — no double-booking, ever." },
  { icon: Video, title: "Online or in-person visits", text: "Meet by secure video or visit the specialist's chamber near you." },
];

/**
 * Brand / trust panel shown beside the login and register forms on large screens.
 */
export function AuthAside({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const quote = TESTIMONIALS[0];
  return (
    <aside className="relative hidden overflow-hidden rounded-3xl bg-linear-to-br from-teal-700 via-teal-800 to-emerald-950 p-10 text-white lg:flex lg:flex-col">
      <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
        <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.14)_1px,transparent_0)] [background-size:26px_26px]" />
      </div>

      <div className="relative">
        <Logo className="[&_span]:text-white" />
      </div>

      <div className="relative mt-12">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-50 backdrop-blur">
          <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" /> {eyebrow}
        </span>
        <h2 className="mt-5 max-w-md text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-teal-50/85">{subtitle}</p>
      </div>

      <ul className="relative mt-9 space-y-4">
        {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
          <li key={itemTitle} className="flex items-start gap-3.5">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-teal-100 backdrop-blur">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold">{itemTitle}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-teal-50/75">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <figure className="relative mt-auto rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
        <Quote className="h-5 w-5 text-teal-200" aria-hidden="true" />
        <blockquote className="mt-2 text-sm leading-relaxed text-teal-50/95">“{quote.quote}”</blockquote>
        <figcaption className="mt-3 flex items-center justify-between gap-3 text-xs">
          <span className="font-bold text-white">
            {quote.name} <span className="font-medium text-teal-100/70">· {quote.role}</span>
          </span>
          <Link href="/about" className="inline-flex items-center gap-1 font-semibold text-teal-100 underline-offset-4 hover:underline">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Our standards
          </Link>
        </figcaption>
      </figure>
    </aside>
  );
}
