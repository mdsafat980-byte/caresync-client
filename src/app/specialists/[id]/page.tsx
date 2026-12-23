"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BriefcaseMedical,
  Building2,
  CalendarDays,
  CalendarX,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  GraduationCap,
  Languages,
  LockKeyhole,
  MapPin,
  MessageSquareText,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Star,
  UserRound,
  Video,
} from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Select,
  Skeleton,
  Stars,
  Textarea,
  buttonClass,
  inputClass,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, ApiError } from "@/lib/api";
import type { Appointment, DoctorProfile, Slot } from "@/lib/types";
import { cn, formatBDT, formatDateKey, formatTime, formatShortDate, localDateKey, parseDateKey } from "@/lib/utils";

function dayTabParts(dateKey: string) {
  const d = parseDateKey(dateKey);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = d ? Math.round((d.getTime() - todayUtc) / 86400000) : 99;
  let top = formatDateKey(dateKey, { weekday: "short" });
  if (diff === 0) top = "Today";
  else if (diff === 1) top = "Tomorrow";
  return { top, bottom: formatDateKey(dateKey, { day: "numeric", month: "short" }) };
}

export default function SpecialistDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const router = useRouter();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [activeDate, setActiveDate] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [formError, setFormError] = useState("");
  const [bookingStep, setBookingStep] = useState<"idle" | "reserving" | "redirecting">("idle");
  const [paymentRetryId, setPaymentRetryId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await api<{ data: DoctorProfile }>(`/doctors/${id}`);
      const profile = res.data;
      setDoctor(profile);
      const slots = profile.availableSlots || [];
      setActiveDate((prev) => (prev && slots.some((s) => s.dateKey === prev) ? prev : slots[0]?.dateKey || ""));
      setSelectedSlotId((prev) => (prev && slots.some((s) => s._id === prev) ? prev : slots[0]?._id || ""));
    } catch (err) {
      setDoctor(null);
      setError(err instanceof Error ? err.message : "Could not load this specialist profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  useEffect(() => {
    if (user?.phone) setPhone((prev) => prev || user.phone || "");
  }, [user]);

  const slotsByDate = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of doctor?.availableSlots || []) {
      const list = map.get(slot.dateKey) || [];
      list.push(slot);
      map.set(slot.dateKey, list);
    }
    return map;
  }, [doctor]);

  const dates = useMemo(() => Array.from(slotsByDate.keys()), [slotsByDate]);
  const daySlots = slotsByDate.get(activeDate) || [];
  const selectedSlot = useMemo(
    () => (doctor?.availableSlots || []).find((s) => s._id === selectedSlotId) || null,
    [doctor, selectedSlotId]
  );
  const booking = bookingStep !== "idle";
  const isPatient = user?.role === "user";

  const chooseDate = (dateKey: string) => {
    setActiveDate(dateKey);
    const list = slotsByDate.get(dateKey) || [];
    if (!list.some((s) => s._id === selectedSlotId)) setSelectedSlotId(list[0]?._id || "");
    setFormError("");
  };

  const handleBook = async () => {
    if (!doctor) return;
    setFormError("");
    if (!selectedSlot) {
      setFormError("Please choose an available time slot.");
      return;
    }
    if (!user) {
      toast.info("Please log in as a patient to reserve this slot.");
      router.push(`/login?redirect=${encodeURIComponent(`/specialists/${id}`)}`);
      return;
    }
    if (user.role !== "user") {
      setFormError("Only patient accounts can book appointments. Please log in with a patient account.");
      return;
    }
    const cleanPhone = phone.trim();
    if (cleanPhone.replace(/\D/g, "").length < 10) {
      setFormError("Please enter a valid mobile number so the clinic can reach you.");
      return;
    }
    if (age !== "" && (Number(age) < 0 || Number(age) > 120)) {
      setFormError("Please enter an age between 0 and 120.");
      return;
    }

    setBookingStep("reserving");
    setPaymentRetryId(null);

    let appointmentId = "";
    try {
      const apptRes = await api<{ data: Appointment }>("/appointments", {
        method: "POST",
        body: {
          slotId: selectedSlot._id,
          symptoms: symptoms.trim(),
          patientPhone: cleanPhone,
          patientAge: age === "" ? undefined : Number(age),
          patientGender: gender || undefined,
        },
      });
      appointmentId = apptRes.data._id;
    } catch (err) {
      setBookingStep("idle");
      const message = err instanceof Error ? err.message : "We couldn't reserve this slot. Please try again.";
      toast.error(message);
      if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
        setSelectedSlotId("");
        setReloadKey((k) => k + 1);
      }
      return;
    }

    try {
      setBookingStep("redirecting");
      const payRes = await api<{ gateway: string; data: { redirectUrl: string; transactionId: string } }>("/payments/init", {
        method: "POST",
        body: { appointmentId },
      });
      if (!payRes?.data?.redirectUrl) throw new Error("Payment session did not return a checkout link.");
      window.location.assign(payRes.data.redirectUrl);
    } catch (err) {
      setBookingStep("idle");
      setPaymentRetryId(appointmentId);
      const message = err instanceof Error ? err.message : "Payment could not be started.";
      toast.error(`${message} Your slot is reserved — retry payment from My Appointments.`);
      setSelectedSlotId("");
      setReloadKey((k) => k + 1);
    }
  };

  /* ------------------------------ Loading ------------------------------ */
  if (loading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-4 w-56" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-col gap-5 sm:flex-row">
                <Skeleton className="h-28 w-28 rounded-3xl" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-5 w-40 rounded-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            </div>
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-60 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-[560px] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  /* ------------------------------ Error ------------------------------ */
  if (error || !doctor) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="This specialist profile isn't available"
          description={error || "The profile you are looking for may have been removed or is no longer listed."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
              </Button>
              <Link href="/specialists" className={buttonClass("primary", "md")}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Browse all specialists
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const rating = Number(doctor.rating || 0);
  const reviews = doctor.reviews || [];
  const completed = doctor.completedConsultations ?? doctor.totalConsultations ?? 0;
  const similar = doctor.similarDoctors || [];
  const fee = selectedSlot?.fee ?? doctor.consultationFee;

  return (
    <div className="flex-1 pb-16">
      {/* Breadcrumb */}
      <div className="border-b border-border/70 bg-card/50">
        <div className="container-page flex flex-wrap items-center gap-1.5 py-3.5 text-xs font-medium text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/specialists" className="transition-colors hover:text-primary">Find Specialists</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href={`/specialists?department=${encodeURIComponent(doctor.department)}`} className="transition-colors hover:text-primary">
            {doctor.department}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-foreground">{doctor.name}</span>
        </div>
      </div>

      <div className="container-page pt-8">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* ============================ LEFT ============================ */}
          <div className="min-w-0 space-y-6">
            {/* Profile header card */}
            <Card className="overflow-hidden">
              <div className="relative h-24 bg-linear-to-r from-teal-600 via-teal-500 to-emerald-500 sm:h-28">
                <div className="hero-grid absolute inset-0 opacity-30" aria-hidden="true" />
              </div>
              <div className="px-5 pb-6 sm:px-7">
                <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-end gap-4">
                    <Avatar
                      src={doctor.image}
                      name={doctor.name}
                      size="xl"
                      className="h-28 w-28 rounded-3xl text-3xl shadow-lg ring-4 ring-card"
                    />
                    <div className="pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="teal">{doctor.department}</Badge>
                        {doctor.isVerified ? (
                          <Badge tone="green">
                            <BadgeCheck className="h-3 w-3" aria-hidden="true" /> BMDC Verified
                          </Badge>
                        ) : (
                          <Badge tone="amber">Approved specialist</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:pb-1">
                    <div className="rounded-2xl border border-border bg-background px-4 py-2 text-right">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Consultation fee</p>
                      <p className="text-xl font-extrabold leading-tight text-foreground">{formatBDT(doctor.consultationFee)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{doctor.name}</h1>
                  <p className="mt-1 text-[15px] font-medium text-muted-foreground">
                    {doctor.designation || "Consultant Specialist"}
                    {doctor.qualifications?.length ? ` · ${doctor.qualifications.join(", ")}` : ""}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Stars value={rating} size={15} />
                      <span className="font-extrabold text-foreground">{rating ? rating.toFixed(1) : "New"}</span>
                      <span className="text-muted-foreground">
                        ({doctor.reviewCount || 0} review{doctor.reviewCount === 1 ? "" : "s"})
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                      {doctor.clinicName || "Private chamber"}
                      {doctor.city ? `, ${doctor.city}` : ""}
                    </span>
                  </div>
                </div>

                {/* Stat tiles */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { icon: BriefcaseMedical, label: "Experience", value: doctor.experienceYears ? `${doctor.experienceYears}+ yrs` : "—" },
                    { icon: UserRound, label: "Consultations", value: `${completed}+` },
                    { icon: Star, label: "Patient rating", value: rating ? `${rating.toFixed(1)} / 5` : "New" },
                    { icon: MessageSquareText, label: "Reviews", value: `${doctor.reviewCount || 0}` },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-border bg-background/60 px-4 py-3">
                      <item.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                      <p className="mt-1.5 text-base font-extrabold leading-tight text-foreground">{item.value}</p>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* About */}
            <Card className="p-5 sm:p-7">
              <h2 className="text-lg font-extrabold tracking-tight text-foreground">About {doctor.name}</h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
                {doctor.about ||
                  `${doctor.name} is a verified ${doctor.department} specialist${doctor.city ? ` based in ${doctor.city}` : ""}. ${
                    doctor.experienceYears ? `With ${doctor.experienceYears}+ years of clinical experience, they ` : "They "
                  }provide evidence-based care for patients through online video consultations and in-person clinic visits.`}
              </p>

              <div className="mt-5 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-2">
                <div className="space-y-2.5">
                  {doctor.bmdcRegNo ? (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      BMDC Reg. No: <span className="font-semibold text-foreground">{doctor.bmdcRegNo}</span>
                    </p>
                  ) : null}
                  {doctor.clinicAddress ? (
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{doctor.clinicAddress}</span>
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2.5">
                  {doctor.languages?.length ? (
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Languages className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>
                        Speaks <span className="font-semibold text-foreground">{doctor.languages.join(", ")}</span>
                      </span>
                    </p>
                  ) : null}
                  {doctor.designation ? (
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{doctor.designation}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>

            {/* Qualifications & services */}
            {(doctor.qualifications?.length || doctor.services?.length) ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {doctor.qualifications?.length ? (
                  <Card className="p-5 sm:p-6">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                      <GraduationCap className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Qualifications
                    </h2>
                    <ul className="mt-3.5 space-y-2.5">
                      {doctor.qualifications.map((q) => (
                        <li key={q} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.6} aria-hidden="true" />
                          {q}
                        </li>
                      ))}
                    </ul>
                  </Card>
                ) : null}
                {doctor.services?.length ? (
                  <Card className="p-5 sm:p-6">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                      <BriefcaseMedical className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Areas of expertise
                    </h2>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {doctor.services.map((s) => (
                        <span key={s} className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground/85">
                          {s}
                        </span>
                      ))}
                    </div>
                  </Card>
                ) : null}
              </div>
            ) : null}

            {/* Reviews */}
            <Card className="p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold tracking-tight text-foreground">Patient reviews</h2>
                <div className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5">
                  <Stars value={rating} size={14} />
                  <span className="text-sm font-extrabold text-foreground">{rating ? rating.toFixed(1) : "—"}</span>
                  <span className="text-xs text-muted-foreground">· {doctor.reviewCount || reviews.length} verified</span>
                </div>
              </div>

              {reviews.length === 0 ? (
                <EmptyState
                  className="mt-5 border-none bg-muted/40 py-8"
                  icon={<MessageSquareText className="h-5 w-5" />}
                  title="No patient reviews yet"
                  description="Only patients who complete a consultation with this specialist can leave a review."
                />
              ) : (
                <ul className="mt-5 space-y-4">
                  {reviews.map((review, idx) => (
                    <li key={review.id || review._id || idx} className="rounded-2xl border border-border bg-background/50 p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={review.patientName} size="sm" className="ring-0" />
                          <div>
                            <p className="text-sm font-bold text-foreground">{review.patientName}</p>
                            <p className="text-xs text-muted-foreground">
                              {review.date ? formatShortDate(review.date) : "Verified visit"} · Completed consultation
                            </p>
                          </div>
                        </div>
                        <Stars value={review.rating} size={13} />
                      </div>
                      {review.comment ? (
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">&ldquo;{review.comment}&rdquo;</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-xs text-muted-foreground">
                Reviews are published with partially masked patient names and can only be submitted after a completed visit.
              </p>
            </Card>
          </div>

          {/* ============================ RIGHT: BOOKING ============================ */}
          <aside className="lg:sticky lg:top-24">
            <Card className="overflow-hidden">
              <div className="border-b border-border bg-muted/40 px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-foreground">Book an appointment</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">Choose a date and time that works for you</p>
                  </div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                    <CalendarDays className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <div className="space-y-5 p-5">
                {paymentRetryId ? (
                  <Alert tone="warning" title="Slot reserved — payment pending">
                    <p>
                      Your slot is locked for you, but the payment page could not be opened. Complete the payment from
                      your dashboard to confirm the appointment.
                    </p>
                    <Link href="/dashboard/patient" className={buttonClass("primary", "sm", "mt-2.5")}>
                      <CreditCard className="h-4 w-4" aria-hidden="true" /> Go to My Appointments
                    </Link>
                  </Alert>
                ) : null}

                {user && !isPatient ? (
                  <Alert tone="warning" title="Patient account required">
                    You are logged in as {user.role === "operator" ? "a specialist" : "an admin"}. Only patient accounts
                    can reserve slots and make payments.
                  </Alert>
                ) : null}

                {dates.length === 0 ? (
                  <EmptyState
                    className="border-none bg-muted/40 px-4 py-8"
                    icon={<CalendarX className="h-5 w-5" />}
                    title="No open slots in the next 7 days"
                    description={`${doctor.name} hasn't published new availability yet. Save this specialist or explore other doctors in ${doctor.department}.`}
                    action={
                      <Link href={`/specialists?department=${encodeURIComponent(doctor.department)}`} className={buttonClass("outline", "sm")}>
                        View {doctor.department} specialists
                      </Link>
                    }
                  />
                ) : (
                  <>
                    {/* Date tabs */}
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Select date</p>
                      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Available dates">
                        {dates.map((dateKey) => {
                          const parts = dayTabParts(dateKey);
                          const active = dateKey === activeDate;
                          return (
                            <button
                              key={dateKey}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => chooseDate(dateKey)}
                              className={cn(
                                "min-w-[72px] shrink-0 cursor-pointer rounded-xl border px-2.5 py-2 text-center transition-all",
                                active
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                                  : "border-border bg-background text-foreground hover:border-primary/40"
                              )}
                            >
                              <span className={cn("block text-[11px] font-bold", active ? "opacity-90" : "text-primary dark:text-accent")}>{parts.top}</span>
                              <span className="mt-0.5 block text-[13px] font-extrabold">{parts.bottom}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Time slots */}
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Available times</p>
                        <span className="text-[11px] font-semibold text-muted-foreground">{daySlots.length} slot{daySlots.length === 1 ? "" : "s"}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {daySlots.map((slot) => {
                          const active = slot._id === selectedSlotId;
                          return (
                            <button
                              key={slot._id}
                              type="button"
                              onClick={() => {
                                setSelectedSlotId(slot._id);
                                setFormError("");
                              }}
                              aria-pressed={active}
                              className={cn(
                                "cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all",
                                active
                                  ? "border-primary bg-primary-soft ring-2 ring-primary/25"
                                  : "border-border bg-background hover:border-primary/40"
                              )}
                            >
                              <span className="flex items-center gap-1.5 text-[13px] font-extrabold text-foreground">
                                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                {formatTime(slot.startTime)}
                              </span>
                              <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                                {slot.mode === "online" ? (
                                  <Video className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Building2 className="h-3 w-3" aria-hidden="true" />
                                )}
                                {slot.mode === "online" ? "Online video" : "In-person"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Selected summary */}
                    {selectedSlot ? (
                      <div className="rounded-2xl border border-primary/20 bg-primary-soft/60 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary dark:text-accent">Your selection</p>
                            <p className="mt-1 text-sm font-extrabold text-foreground">
                              {formatDateKey(selectedSlot.dateKey, { weekday: "long", day: "numeric", month: "long" })}
                            </p>
                            <p className="text-[13px] font-medium text-muted-foreground">
                              {formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)} ·{" "}
                              {selectedSlot.mode === "online" ? "Online video consultation" : "In-person clinic visit"}
                            </p>
                          </div>
                          <p className="shrink-0 text-lg font-extrabold text-foreground">{formatBDT(selectedSlot.fee)}</p>
                        </div>
                        {selectedSlot.mode === "in-person" && (selectedSlot.clinicName || selectedSlot.clinicAddress) ? (
                          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                            <span>{[selectedSlot.clinicName, selectedSlot.clinicAddress].filter(Boolean).join(" — ")}</span>
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Patient details */}
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Mobile number" htmlFor="booking-phone" required className="col-span-2">
                          <input
                            id="booking-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+8801XXXXXXXXX"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Age" htmlFor="booking-age">
                          <input
                            id="booking-age"
                            type="number"
                            min={0}
                            max={120}
                            inputMode="numeric"
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            placeholder="e.g. 32"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Gender" htmlFor="booking-gender">
                          <Select id="booking-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                            <option value="">Prefer not to say</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </Select>
                        </Field>
                      </div>
                      <Field
                        label="Describe your symptoms"
                        htmlFor="booking-symptoms"
                        hint="Optional, but it helps the specialist prepare for your visit."
                      >
                        <Textarea
                          id="booking-symptoms"
                          rows={3}
                          maxLength={2000}
                          value={symptoms}
                          onChange={(e) => setSymptoms(e.target.value)}
                          placeholder="e.g. Chest discomfort after walking for 3 days, blood pressure 150/95…"
                        />
                      </Field>
                    </div>

                    {formError ? (
                      <Alert tone="danger" icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />}>
                        {formError}
                      </Alert>
                    ) : null}

                    <Button
                      size="lg"
                      className="w-full"
                      loading={booking}
                      disabled={!selectedSlot || (Boolean(user) && !isPatient)}
                      onClick={handleBook}
                    >
                      {booking ? (
                        bookingStep === "reserving" ? (
                          "Reserving your slot…"
                        ) : (
                          "Opening secure checkout…"
                        )
                      ) : (
                        <>
                          <LockKeyhole className="h-4.5 w-4.5" aria-hidden="true" />
                          {user ? `Reserve & pay ${formatBDT(fee)}` : "Log in to reserve & pay"}
                        </>
                      )}
                    </Button>

                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        Your slot is locked the moment you reserve — no double-booking.
                      </li>
                      <li className="flex items-start gap-2">
                        <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        Pay securely via SSLCommerz (bKash, Nagad, cards) or the built-in demo checkout.
                      </li>
                      <li className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        Cancel before your visit for a refund record; the slot is released automatically.
                      </li>
                    </ul>
                  </>
                )}
              </div>
            </Card>
          </aside>
        </div>

        {/* Similar specialists */}
        {similar.length > 0 ? (
          <section className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">Same department</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Similar {doctor.department} specialists</h2>
              </div>
              <Link href={`/specialists?department=${encodeURIComponent(doctor.department)}`} className={buttonClass("outline", "sm")}>
                View all <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <DoctorCard key={item._id} doctor={item} />
              ))}
            </div>
          </section>
        ) : null}

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Booked on {formatShortDate(localDateKey())} · CareSync does not provide emergency services. In an emergency, call 999.
        </p>
      </div>
    </div>
  );
}
