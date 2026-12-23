"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, SearchX } from "lucide-react";
import { DoctorCard, DoctorCardSkeleton } from "@/components/doctor-card";
import { Button, EmptyState, SectionHeading, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { DoctorProfile } from "@/lib/types";

export function FeaturedSpecialists() {
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api<{ data: DoctorProfile[] }>("/doctors/featured?limit=6")
      .then((res) => setDoctors(res.data || []))
      .catch((err: Error) => setError(err.message || "Could not load featured specialists."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            align="left"
            eyebrow="Featured specialists"
            title={
              <>
                Highly rated doctors, <span className="text-primary">ready to see you</span>
              </>
            }
            subtitle="Every profile below belongs to a BMDC-verified specialist whose licence and board certificates were reviewed by the CareSync clinical team."
          />
          <Link href="/specialists" className={buttonClass("outline", "md", "shrink-0")}>
            View all specialists <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <DoctorCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title="We couldn't load the featured specialists"
              description={error}
              action={
                <Button variant="outline" onClick={load}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
                </Button>
              }
            />
          ) : doctors.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title="No verified specialists to show yet"
              description="Our clinical team is reviewing new specialist applications. Please check back shortly or browse all departments."
              action={
                <Link href="/clinics" className={buttonClass("primary", "md")}>
                  Browse departments
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor._id} doctor={doctor} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
