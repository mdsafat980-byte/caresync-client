"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, BriefcaseMedical, Heart, MapPin, Star } from "lucide-react";
import { Avatar, Badge, Stars } from "@/components/ui";
import { useWishlist } from "@/context/wishlist-context";
import type { DoctorProfile } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";

export function DoctorCard({ doctor, compact = false }: { doctor: DoctorProfile; compact?: boolean }) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(doctor.userId);
  const href = `/specialists/${doctor.userId}`;
  const rating = Number(doctor.rating || 0);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(11,36,34,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-xl hover:shadow-teal-900/8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-br from-teal-500/8 via-transparent to-emerald-500/8 opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />

      <div className="relative flex flex-1 flex-col p-5">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <Avatar
              src={doctor.image}
              name={doctor.name}
              size="xl"
              className="h-20 w-20 rounded-2xl text-xl shadow-sm ring-0 ring-offset-0"
            />
            {doctor.isVerified ? (
              <span
                className="absolute -bottom-1.5 -right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground"
                title="BMDC-verified specialist"
              >
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            ) : null}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-[17px] font-extrabold tracking-tight text-foreground">
                  <Link href={href} className="outline-none after:absolute after:inset-0 after:z-0 focus-visible:after:rounded-2xl">
                    {doctor.name}
                  </Link>
                </h3>
                <p className="mt-0.5 line-clamp-1 text-[13px] font-medium text-muted-foreground">
                  {doctor.designation || "Consultant Specialist"}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void toggle(doctor.userId, doctor.name);
                }}
                aria-label={saved ? `Remove ${doctor.name} from saved specialists` : `Save ${doctor.name} to your specialists`}
                aria-pressed={saved}
                title={saved ? "Saved — click to remove" : "Save specialist"}
                className={cn(
                  "relative z-10 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all active:scale-90",
                  saved
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-500"
                    : "border-border bg-card text-muted-foreground hover:border-rose-400/40 hover:text-rose-500"
                )}
              >
                <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <Badge tone="teal">{doctor.department}</Badge>
              {doctor.isVerified ? (
                <Badge tone="green">
                  <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {!compact ? (
          <div className="mt-4 space-y-2 text-[13px] text-muted-foreground">
            {doctor.qualifications?.length ? (
              <p className="line-clamp-1 font-medium text-foreground/80">{doctor.qualifications.join(", ")}</p>
            ) : null}
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="line-clamp-2">
                {doctor.clinicName || "Private chamber"}
                {doctor.city ? ` · ${doctor.city}` : ""}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseMedical className="h-4 w-4 text-primary" aria-hidden="true" />
                {doctor.experienceYears ? `${doctor.experienceYears} yrs experience` : "Experienced consultant"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Stars value={rating} size={13} />
                <span className="font-bold text-foreground">{rating ? rating.toFixed(1) : "New"}</span>
                <span>({doctor.reviewCount || 0})</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Stars value={rating} size={13} />
              <span className="font-bold text-foreground">{rating ? rating.toFixed(1) : "New"}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {doctor.reviewCount || 0} reviews
            </span>
            {doctor.city ? <span>{doctor.city}</span> : null}
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-border/80 bg-muted/35 px-5 py-3.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Consultation fee</p>
          <p className="text-lg font-extrabold leading-tight text-foreground">
            {formatBDT(doctor.consultationFee)}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">/ visit</span>
          </p>
        </div>
        <Link
          href={href}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all hover:brightness-95 active:scale-[0.97]"
        >
          Book Now <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function DoctorCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-4">
        <div className="shimmer h-20 w-20 rounded-2xl" />
        <div className="flex-1 space-y-2.5 pt-1">
          <div className="shimmer h-4 w-3/4 rounded-md" />
          <div className="shimmer h-3 w-1/2 rounded-md" />
          <div className="flex gap-2">
            <div className="shimmer h-5 w-20 rounded-full" />
            <div className="shimmer h-5 w-16 rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="shimmer h-3.5 w-11/12 rounded-md" />
        <div className="shimmer h-3.5 w-2/3 rounded-md" />
        <div className="shimmer h-3.5 w-1/2 rounded-md" />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
        <div className="shimmer h-8 w-24 rounded-lg" />
        <div className="shimmer h-9 w-24 rounded-xl" />
      </div>
    </div>
  );
}
