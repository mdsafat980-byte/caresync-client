import Link from "next/link";
import { ArrowLeft, Compass, LifeBuoy, Search } from "lucide-react";

const primaryBtn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/25 transition-all hover:brightness-95 active:scale-[0.98]";
const outlineBtn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-all hover:border-primary/50 hover:bg-primary-soft/50 active:scale-[0.98]";
const ghostBtn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98]";

export default function NotFound() {
  return (
    <section className="mesh-bg flex flex-1 items-center py-20">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-7xl font-extrabold tracking-tight text-primary sm:text-8xl">404</p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            This page has stepped out of the clinic
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            The page you are looking for may have been moved, renamed or never existed. Let&apos;s get you back to
            finding the right specialist.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className={primaryBtn}>
              <ArrowLeft className="h-4 w-4" /> Back to Home
            </Link>
            <Link href="/specialists" className={outlineBtn}>
              <Search className="h-4 w-4" /> Find a Specialist
            </Link>
            <Link href="/contact" className={ghostBtn}>
              <LifeBuoy className="h-4 w-4" /> Contact Support
            </Link>
          </div>
          <div className="mt-10 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground">
            <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
            Popular right now: Cardiology · Paediatrics · Dermatology · Orthopaedics
          </div>
        </div>
      </div>
    </section>
  );
}
