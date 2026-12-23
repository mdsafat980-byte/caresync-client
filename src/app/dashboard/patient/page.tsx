"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Building2,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  MapPin,
  Pill,
  ReceiptText,
  RefreshCw,
  Sparkles,
  Star,
  Stethoscope,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import { DashboardHero, StatCard, TabBar } from "@/components/dashboard/shared";
import { DoctorCard } from "@/components/doctor-card";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  Skeleton,
  StatusBadge,
  Stars,
  Textarea,
  buttonClass,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { useWishlist } from "@/context/wishlist-context";
import { api } from "@/lib/api";
import { downloadInvoicePdf } from "@/lib/invoice";
import type { Appointment, Payment } from "@/lib/types";
import {
  cn,
  firstName,
  formatBDT,
  formatDateKey,
  formatTime,
  formatTimestamp,
  labelize,
  localDateKey,
} from "@/lib/utils";

type TabKey = "appointments" | "payments" | "saved";
type Scope = "all" | "upcoming" | "completed" | "cancelled";

interface MyAppointmentsResponse {
  data: Appointment[];
  summary: { totalAppointments: number; upcoming: number; completed: number; cancelled: number; totalPaid: number };
}

interface MyPaymentsResponse {
  data: Payment[];
  summary: { totalTransactions: number; paidTotal: number };
}

const ACTIVE_STATUSES = ["pending", "confirmed", "in-progress"];

function AppointmentSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-4">
        <Skeleton className="h-14 w-14 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>
    </Card>
  );
}

function PatientDashboardContent() {
  const { user } = useAuth();
  const { savedDoctors, loading: wishlistLoading } = useWishlist();

  const [tab, setTab] = useState<TabKey>("appointments");
  const [scope, setScope] = useState<Scope>("all");

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [summary, setSummary] = useState<MyAppointmentsResponse["summary"] | null>(null);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);

  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsSummary, setPaymentsSummary] = useState<MyPaymentsResponse["summary"] | null>(null);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [downloadingPaymentId, setDownloadingPaymentId] = useState<string | null>(null);

  const [payingId, setPayingId] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<Appointment | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<Appointment | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    setAppointmentsError(null);
    try {
      const res = await api<MyAppointmentsResponse>("/appointments/my");
      setAppointments(res.data || []);
      setSummary(res.summary);
    } catch (error) {
      setAppointmentsError(error instanceof Error ? error.message : "Could not load your appointments.");
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const res = await api<MyPaymentsResponse>("/payments/my");
      setPayments(res.data || []);
      setPaymentsSummary(res.summary);
    } catch (error) {
      setPaymentsError(error instanceof Error ? error.message : "Could not load your payment history.");
    } finally {
      setPaymentsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppointments();
    void loadPayments();
  }, [loadAppointments, loadPayments]);

  const todayKey = localDateKey();

  const counts = useMemo(
    () => ({
      all: appointments.length,
      upcoming: appointments.filter((a) => ACTIVE_STATUSES.includes(a.status) && a.dateKey >= todayKey).length,
      completed: appointments.filter((a) => a.status === "completed").length,
      cancelled: appointments.filter((a) => a.status === "cancelled").length,
    }),
    [appointments, todayKey]
  );

  const filtered = useMemo(() => {
    if (scope === "upcoming") return appointments.filter((a) => ACTIVE_STATUSES.includes(a.status) && a.dateKey >= todayKey);
    if (scope === "completed") return appointments.filter((a) => a.status === "completed");
    if (scope === "cancelled") return appointments.filter((a) => a.status === "cancelled");
    return appointments;
  }, [appointments, scope, todayKey]);

  const totalPaid = summary?.totalPaid ?? paymentsSummary?.paidTotal ?? 0;

  /* ------------------------------- Actions ------------------------------- */
  const handlePayNow = async (appointment: Appointment) => {
    if (payingId) return;
    setPayingId(appointment._id);
    try {
      const res = await api<{ gateway: string; data: { redirectUrl?: string; transactionId?: string } }>("/payments/init", {
        method: "POST",
        body: { appointmentId: appointment._id },
      });
      const url = res.data?.redirectUrl;
      if (!url) throw new Error("The payment session did not return a checkout link. Please try again.");
      window.location.assign(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start the payment. Please try again.");
      setPayingId(null);
    }
  };

  const submitCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      const res = await api<{ message: string; data: Appointment }>(`/appointments/${cancelTarget._id}/cancel`, {
        method: "PATCH",
        body: { reason: cancelReason.trim() || undefined },
      });
      toast.success(res.message || "Appointment cancelled successfully.");
      setCancelTarget(null);
      setCancelReason("");
      await Promise.all([loadAppointments(), loadPayments()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel this appointment.");
    } finally {
      setCancelling(false);
    }
  };

  const openDetail = async (appointment: Appointment) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await api<{ data: Appointment }>(`/appointments/${appointment._id}`);
      setDetail(res.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load appointment details.");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const openReview = (appointment: Appointment) => {
    setReviewTarget(appointment);
    setReviewRating(appointment.rating || 0);
    setReviewHover(0);
    setReviewComment(appointment.reviewComment || "");
  };

  const submitReview = async () => {
    if (!reviewTarget || reviewing) return;
    if (!reviewRating) {
      toast.error("Please select a star rating before submitting.");
      return;
    }
    setReviewing(true);
    try {
      const res = await api<{ message: string }>(`/appointments/${reviewTarget._id}/review`, {
        method: "POST",
        body: { rating: reviewRating, comment: reviewComment.trim() },
      });
      toast.success(res.message || "Thank you! Your feedback has been recorded.");
      setReviewTarget(null);
      await loadAppointments();
      if (detail && detail._id === reviewTarget._id) {
        setDetail((prev) => (prev ? { ...prev, rating: reviewRating, reviewComment: reviewComment.trim() } : prev));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit your review. Please try again.");
    } finally {
      setReviewing(false);
    }
  };

  const downloadFromAppointment = (appointment: Appointment) => {
    try {
      downloadInvoicePdf({ appointment, payment: appointment.payment || null });
      toast.success(`Invoice for ${appointment.bookingRef} downloaded.`);
    } catch {
      toast.error("Could not generate the invoice PDF. Please try again.");
    }
  };

  const downloadFromPayment = async (payment: Payment) => {
    if (downloadingPaymentId) return;
    setDownloadingPaymentId(payment._id);
    try {
      const res = await api<{ data: Appointment }>(`/appointments/${payment.appointmentId}`);
      downloadInvoicePdf({ appointment: res.data, payment });
      toast.success(`Invoice for ${payment.bookingRef} downloaded.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate the invoice PDF. Please try again.");
    } finally {
      setDownloadingPaymentId(null);
    }
  };

  /* -------------------------------- Render ------------------------------- */
  const tabs = [
    { key: "appointments" as TabKey, label: "My Appointments", icon: CalendarDays, count: appointments.length },
    { key: "payments" as TabKey, label: "Payment History", icon: ReceiptText, count: payments.length },
    { key: "saved" as TabKey, label: "Saved Specialists", icon: Heart, count: savedDoctors.length },
  ];

  const scopes: { key: Scope; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "upcoming", label: "Upcoming", count: counts.upcoming },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  return (
    <div className="space-y-7">
      <DashboardHero
        eyebrow="Patient dashboard"
        title={`Welcome back, ${firstName(user?.name || "there")}`}
        subtitle="Track every consultation in one place — pay securely, view prescriptions, download invoices and rebook your trusted specialists."
        right={
          <div className="flex flex-wrap gap-2">
            <Link href="/specialists" className={buttonClass("primary", "md")}>
              <Stethoscope className="h-4 w-4" aria-hidden="true" /> Find a specialist
            </Link>
            <Link href="/ai-assistant" className={buttonClass("outline", "md")}>
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Ask AI Assistant
            </Link>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Upcoming visits"
          value={counts.upcoming}
          hint="Confirmed, pending and in-progress bookings from today onward"
          icon={CalendarDays}
          tone="teal"
        />
        <StatCard
          label="Completed consultations"
          value={counts.completed}
          hint="Prescriptions and notes stay available in your appointment history"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Total paid"
          value={formatBDT(totalPaid)}
          hint={`${paymentsSummary?.totalTransactions ?? payments.length} payment transactions recorded`}
          icon={Wallet}
          tone="sky"
        />
        <StatCard
          label="Saved specialists"
          value={savedDoctors.length}
          hint="Your shortlist for quick rebooking"
          icon={Heart}
          tone="rose"
        />
      </div>

      <TabBar tabs={tabs} active={tab} onChange={setTab} label="Patient dashboard sections" />

      {/* ------------------------------ Appointments ------------------------------ */}
      {tab === "appointments" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter appointments by scope">
            {scopes.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setScope(item.key)}
                aria-pressed={scope === item.key}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97]",
                  scope === item.key
                    ? "border-primary/40 bg-primary-soft text-primary dark:text-accent"
                    : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
                )}
              >
                {item.label}
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none", scope === item.key ? "bg-primary/15" : "bg-muted")}>
                  {item.count}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadAppointments()}
              disabled={appointmentsLoading}
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${appointmentsLoading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
            </button>
          </div>

          {appointmentsLoading ? (
            <div className="space-y-4">
              <AppointmentSkeleton />
              <AppointmentSkeleton />
              <AppointmentSkeleton />
            </div>
          ) : appointmentsError ? (
            <Alert tone="danger" title="Couldn't load your appointments">
              {appointmentsError}{" "}
              <button type="button" onClick={() => void loadAppointments()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<CalendarX2 className="h-6 w-6" aria-hidden="true" />}
              title={
                scope === "all"
                  ? "No appointments yet"
                  : scope === "upcoming"
                    ? "No upcoming appointments"
                    : scope === "completed"
                      ? "No completed consultations yet"
                      : "No cancelled appointments"
              }
              description={
                scope === "upcoming"
                  ? "Book a verified specialist at a time that suits you — your confirmed visits will appear right here."
                  : "When you book a consultation, it will show up here with its status, payment and prescription details."
              }
              action={
                <Link href="/specialists" className={buttonClass("primary", "md")}>
                  Find a specialist <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((appt) => {
                const canPay = appt.paymentStatus !== "paid" && appt.paymentStatus !== "refunded" && ["pending", "confirmed"].includes(appt.status);
                const canCancel = ["pending", "confirmed"].includes(appt.status);
                const canReview = appt.status === "completed" && !appt.rating;
                return (
                  <Card key={appt._id} className="overflow-hidden">
                    {/* Top row */}
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-4">
                        <Avatar src={appt.doctorImage} name={appt.doctorName} size="lg" className="rounded-2xl" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-extrabold tracking-tight text-foreground">{appt.doctorName}</h3>
                            {appt.department ? <Badge tone="teal">{appt.department}</Badge> : null}
                          </div>
                          <p className="mt-0.5 text-[13px] font-medium text-muted-foreground">
                            {appt.designation || "Consultant Specialist"}
                            {appt.bmdcRegNo ? ` · BMDC ${appt.bmdcRegNo}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <StatusBadge status={appt.status} />
                            <StatusBadge status={appt.paymentStatus} />
                            <Badge tone="neutral">
                              <ReceiptText className="h-3 w-3" aria-hidden="true" /> {appt.bookingRef}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-left sm:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-muted-foreground">Consultation fee</p>
                        <p className="text-xl font-extrabold text-foreground">{formatBDT(appt.fee)}</p>
                        {appt.paymentStatus === "unpaid" ? (
                          <p className="mt-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">Payment pending</p>
                        ) : null}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="grid gap-3 border-t border-border/70 bg-muted/20 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="flex items-start gap-2.5">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Date</p>
                          <p className="text-[13px] font-semibold text-foreground">{formatDateKey(appt.dateKey)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Time</p>
                          <p className="text-[13px] font-semibold text-foreground">
                            {formatTime(appt.startTime)} – {formatTime(appt.endTime)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        {appt.mode === "online" ? (
                          <Video className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        ) : (
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        )}
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Mode</p>
                          <p className="text-[13px] font-semibold text-foreground">
                            {appt.mode === "online" ? "Online video consultation" : "In-person clinic visit"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                            {appt.mode === "online" ? "Chamber" : "Clinic"}
                          </p>
                          <p className="truncate text-[13px] font-semibold text-foreground">{appt.clinicName || "CareSync partner chamber"}</p>
                        </div>
                      </div>
                      {appt.symptoms ? (
                        <div className="sm:col-span-2 lg:col-span-4">
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Reason for visit</p>
                          <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{appt.symptoms}</p>
                        </div>
                      ) : null}
                      {appt.status === "cancelled" && appt.cancellationReason ? (
                        <div className="sm:col-span-2 lg:col-span-4">
                          <p className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/8 px-3 py-2 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                            <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              <span className="font-bold">Cancellation reason:</span> {appt.cancellationReason}
                              {appt.paymentStatus === "refunded" ? " · Your payment is marked refunded." : ""}
                            </span>
                          </p>
                        </div>
                      ) : null}
                      {appt.rating ? (
                        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
                          <Stars value={appt.rating} size={14} />
                          <span className="text-xs font-semibold text-muted-foreground">
                            You rated this consultation {appt.rating}/5
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-4">
                      {canPay ? (
                        <Button size="sm" onClick={() => void handlePayNow(appt)} loading={payingId === appt._id} disabled={Boolean(payingId)}>
                          {payingId !== appt._id ? <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                          {payingId === appt._id ? "Opening checkout…" : "Pay now"}
                        </Button>
                      ) : null}
                      <Button size="sm" variant="outline" onClick={() => void openDetail(appt)}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" /> View details
                      </Button>
                      {canReview ? (
                        <Button size="sm" variant="soft" onClick={() => openReview(appt)}>
                          <Star className="h-3.5 w-3.5" aria-hidden="true" /> Rate consultation
                        </Button>
                      ) : null}
                      {appt.paymentStatus === "paid" || appt.paymentStatus === "refunded" ? (
                        <Button size="sm" variant="ghost" onClick={() => downloadFromAppointment(appt)}>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Invoice PDF
                        </Button>
                      ) : null}
                      {canCancel ? (
                        <Button
                          size="sm"
                          variant="danger"
                          className="sm:ml-auto"
                          onClick={() => {
                            setCancelTarget(appt);
                            setCancelReason("");
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Cancel appointment
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* ------------------------------ Payment history ------------------------------ */}
      {tab === "payments" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-foreground">Payment history</h2>
              <p className="text-xs text-muted-foreground">
                {paymentsSummary
                  ? `${paymentsSummary.totalTransactions} transactions · ${formatBDT(paymentsSummary.paidTotal)} paid in total`
                  : "All your CareSync transactions, receipts and invoices."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadPayments()}
              disabled={paymentsLoading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${paymentsLoading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
            </button>
          </div>

          {paymentsLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-9 w-28 rounded-xl" />
                  </div>
                </Card>
              ))}
            </div>
          ) : paymentsError ? (
            <Alert tone="danger" title="Couldn't load payment history">
              {paymentsError}{" "}
              <button type="button" onClick={() => void loadPayments()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : payments.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-6 w-6" aria-hidden="true" />}
              title="No payments yet"
              description="Once you pay for a consultation, your transaction reference, gateway receipt and invoice will be listed here."
              action={
                <Link href="/specialists" className={buttonClass("primary", "md")}>
                  Book a consultation <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <Card key={payment._id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                          payment.status === "paid"
                            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
                            : payment.status === "unpaid"
                              ? "bg-amber-500/12 text-amber-600 dark:text-amber-300"
                              : "bg-rose-500/12 text-rose-600 dark:text-rose-300"
                        )}
                      >
                        <ReceiptText className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-extrabold text-foreground">{formatBDT(payment.amount)}</p>
                          <StatusBadge status={payment.status} />
                          <Badge tone="neutral">{payment.gateway === "sslcommerz" ? "SSLCommerz" : "Demo gateway"}</Badge>
                        </div>
                        <p className="mt-1 text-[13px] font-medium text-foreground">
                          {payment.doctorName || "CareSync Specialist"}
                          {payment.appointment?.department ? ` · ${payment.appointment.department}` : ""}
                        </p>
                        <p className="mt-0.5 break-all text-[11px] text-muted-foreground">
                          Ref {payment.bookingRef} · Txn {payment.transactionId}
                          {payment.cardBrand ? ` · ${payment.cardBrand}` : ""} · {formatTimestamp(payment.paidAt || payment.createdAt)}
                        </p>
                        {payment.appointment?.dateKey ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Appointment: {formatDateKey(payment.appointment.dateKey)} at {formatTime(payment.appointment.startTime)}
                            {payment.appointment.status ? ` · ${labelize(payment.appointment.status)}` : ""}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void downloadFromPayment(payment)}
                        loading={downloadingPaymentId === payment._id}
                        disabled={Boolean(downloadingPaymentId)}
                      >
                        {downloadingPaymentId !== payment._id ? <Download className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                        {downloadingPaymentId === payment._id ? "Preparing…" : "Invoice PDF"}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* ------------------------------ Saved specialists ------------------------------ */}
      {tab === "saved" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-foreground">Saved specialists</h2>
              <p className="text-xs text-muted-foreground">Your shortlist — tap the heart on any profile to add or remove specialists.</p>
            </div>
            <Link href="/specialists" className={buttonClass("outline", "sm")}>
              Browse all specialists <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {wishlistLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="p-5">
                  <div className="flex gap-4">
                    <Skeleton className="h-20 w-20 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="mt-5 h-16 w-full" />
                </Card>
              ))}
            </div>
          ) : savedDoctors.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" aria-hidden="true" />}
              title="No saved specialists yet"
              description="Tap the heart icon on a specialist's card or profile to shortlist them for quick rebooking."
              action={
                <Link href="/specialists" className={buttonClass("primary", "md")}>
                  Find a specialist <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {savedDoctors.map((doctor) => (
                <DoctorCard key={doctor._id} doctor={doctor} />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* ------------------------------ Cancel modal ------------------------------ */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        title="Cancel this appointment?"
        description={cancelTarget ? `${cancelTarget.doctorName} · ${formatDateKey(cancelTarget.dateKey)} at ${formatTime(cancelTarget.startTime)}` : undefined}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>
              Keep appointment
            </Button>
            <Button variant="danger" onClick={() => void submitCancel()} loading={cancelling}>
              {cancelling ? "Cancelling…" : "Yes, cancel appointment"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {cancelTarget?.paymentStatus === "paid" ? (
            <Alert tone="warning" title="Refund information">
              You&apos;ve already paid {formatBDT(cancelTarget.fee)} for this consultation. Cancelling marks the payment as refunded — the amount is returned
              to your original payment method within 5–7 business days (sandbox refunds are simulated instantly).
            </Alert>
          ) : (
            <Alert tone="info">No payment has been made for this booking, so there is nothing to refund.</Alert>
          )}
          <Alert tone="warning" title="The slot will be released immediately">
            Another patient will be able to book this time once you cancel. You can always book a new slot with the same specialist later.
          </Alert>
          <Field label="Reason for cancellation (optional)" htmlFor="cancel-reason" hint="Helps our care team improve the booking experience.">
            <Textarea
              id="cancel-reason"
              rows={3}
              maxLength={400}
              placeholder="e.g. My schedule changed and I can't attend at this time."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              disabled={cancelling}
            />
          </Field>
        </div>
      </Modal>

      {/* ------------------------------ Review modal ------------------------------ */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => {
          if (!reviewing) setReviewTarget(null);
        }}
        title="Rate your consultation"
        description={reviewTarget ? `How was your visit with ${reviewTarget.doctorName}?` : undefined}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setReviewTarget(null)} disabled={reviewing}>
              Cancel
            </Button>
            <Button onClick={() => void submitReview()} loading={reviewing} disabled={!reviewRating}>
              {reviewing ? "Submitting…" : "Submit review"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <p className="text-[13px] font-semibold text-foreground">
              Your rating <span className="text-danger">*</span>
            </p>
            <div className="mt-2 flex items-center gap-2" role="radiogroup" aria-label="Rating out of 5 stars">
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= (reviewHover || reviewRating);
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={reviewRating === value}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    onMouseEnter={() => setReviewHover(value)}
                    onMouseLeave={() => setReviewHover(0)}
                    onClick={() => setReviewRating(value)}
                    disabled={reviewing}
                    className="cursor-pointer rounded-xl p-1 transition-transform hover:scale-110 active:scale-95 disabled:opacity-60"
                  >
                    <Star
                      className={cn("h-8 w-8 transition-colors", active ? "fill-amber-400 text-amber-400" : "fill-transparent text-muted-foreground/40")}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              <span className="ml-1 text-sm font-bold text-foreground">{reviewRating ? `${reviewRating}/5` : "Select a rating"}</span>
            </div>
          </div>
          <Field label="Share your experience (optional)" htmlFor="review-comment" hint="Your review appears on the specialist's public profile to help other patients.">
            <Textarea
              id="review-comment"
              rows={4}
              maxLength={600}
              placeholder="Was the consultation clear and helpful? Did the specialist explain your diagnosis and treatment plan well?"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              disabled={reviewing}
            />
          </Field>
        </div>
      </Modal>

      {/* ------------------------------ Detail modal ------------------------------ */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Appointment details"
        description={detail ? `${detail.bookingRef} · ${detail.doctorName}` : "Loading your consultation record…"}
        size="lg"
        footer={
          <>
            {detail ? (
              <Button variant="outline" onClick={() => downloadFromAppointment(detail)}>
                <Download className="h-4 w-4" aria-hidden="true" /> Download invoice PDF
              </Button>
            ) : null}
            <Button onClick={() => setDetailOpen(false)}>Close</Button>
          </>
        }
      >
        {detailLoading || !detail ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Summary */}
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-muted/25 p-4">
              <div className="flex items-center gap-3.5">
                <Avatar src={detail.doctorImage} name={detail.doctorName} size="lg" className="rounded-2xl" />
                <div>
                  <p className="text-base font-extrabold text-foreground">{detail.doctorName}</p>
                  <p className="text-xs font-medium text-muted-foreground">
                    {detail.designation || "Consultant Specialist"} · {detail.department}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusBadge status={detail.status} />
                    <StatusBadge status={detail.paymentStatus} />
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Fee</p>
                <p className="text-xl font-extrabold text-foreground">{formatBDT(detail.fee)}</p>
              </div>
            </div>

            {/* Details grid */}
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Date &amp; time</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {formatDateKey(detail.dateKey)}
                  <span className="block text-xs font-medium text-muted-foreground">
                    {formatTime(detail.startTime)} – {formatTime(detail.endTime)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Mode</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-foreground">
                  {detail.mode === "online" ? <Video className="h-4 w-4 text-primary" aria-hidden="true" /> : <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />}
                  {detail.mode === "online" ? "Online video consultation" : "In-person clinic visit"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Clinic / chamber</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {detail.clinicName || "CareSync partner chamber"}
                  {detail.clinicAddress ? <span className="block text-xs font-medium text-muted-foreground">{detail.clinicAddress}</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Booking reference</dt>
                <dd className="mt-1 font-semibold text-foreground">{detail.bookingRef}</dd>
              </div>
              {detail.symptoms ? (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Your symptoms / reason for visit</dt>
                  <dd className="mt-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground">{detail.symptoms}</dd>
                </div>
              ) : null}
              {detail.status === "cancelled" ? (
                <div className="sm:col-span-2">
                  <Alert tone="danger" title="This appointment was cancelled">
                    {detail.cancellationReason || "Cancelled"}
                    {detail.cancelledAt ? ` · ${formatTimestamp(detail.cancelledAt)}` : ""}
                    {detail.paymentStatus === "refunded" ? " · Payment marked as refunded." : ""}
                  </Alert>
                </div>
              ) : null}
            </dl>

            {/* Prescription */}
            <div className="rounded-2xl border border-border p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                <Pill className="h-4 w-4 text-primary" aria-hidden="true" /> Digital prescription
              </h3>
              {detail.prescription && (detail.prescription.diagnosis || detail.prescription.medicines?.length || detail.prescription.advice) ? (
                <div className="mt-3 space-y-3.5">
                  {detail.prescription.diagnosis ? (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Diagnosis</p>
                      <p className="mt-0.5 text-sm font-semibold text-foreground">{detail.prescription.diagnosis}</p>
                    </div>
                  ) : null}
                  {detail.prescription.medicines?.length ? (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Medicines</p>
                      <ul className="mt-1.5 space-y-2">
                        {detail.prescription.medicines.map((med, idx) => (
                          <li key={`${med.name}-${idx}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-muted/40 px-3.5 py-2.5 text-sm">
                            <span className="font-bold text-foreground">{med.name}</span>
                            {med.dosage ? <span className="text-xs font-semibold text-primary dark:text-accent">{med.dosage}</span> : null}
                            <span className="text-xs text-muted-foreground">
                              {[med.frequency, med.duration].filter(Boolean).join(" · ") || "As directed"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {detail.prescription.advice ? (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Advice</p>
                      <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{detail.prescription.advice}</p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    {detail.prescription.followUpDate ? (
                      <span>
                        <span className="font-bold text-foreground">Follow-up:</span> {formatDateKey(detail.prescription.followUpDate)}
                      </span>
                    ) : null}
                    {detail.prescription.issuedAt ? <span>Issued {formatTimestamp(detail.prescription.issuedAt)}</span> : null}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                  {detail.status === "completed"
                    ? "No digital prescription was attached to this consultation."
                    : "Your specialist will issue a digital prescription after the consultation. It will appear here automatically."}
                </p>
              )}
            </div>

            {/* Consultation notes */}
            <div className="rounded-2xl border border-border p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" /> Consultation notes
              </h3>
              {detail.consultationNotes ? (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{detail.consultationNotes}</p>
              ) : (
                <p className="mt-2 text-[13px] text-muted-foreground">Notes shared by your specialist will appear here after the visit.</p>
              )}
              {detail.notesFileUrl ? (
                <a
                  href={detail.notesFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground dark:text-accent"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open attached notes file
                </a>
              ) : null}
            </div>

            {/* Payment */}
            {detail.payment ? (
              <div className="rounded-2xl border border-border p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                  <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" /> Payment record
                </h3>
                <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Amount</dt>
                    <dd className="mt-0.5 font-bold text-foreground">{formatBDT(detail.payment.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Status</dt>
                    <dd className="mt-0.5">
                      <StatusBadge status={detail.payment.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Transaction ID</dt>
                    <dd className="mt-0.5 break-all font-semibold text-foreground">{detail.payment.transactionId}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Gateway</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {detail.payment.gateway === "sslcommerz" ? "SSLCommerz" : "CareSync Demo Gateway"}
                      {detail.payment.cardBrand ? ` · ${detail.payment.cardBrand}` : ""}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}

            {/* Review */}
            {detail.status === "completed" ? (
              detail.rating ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-foreground">Your rating</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Stars value={detail.rating} size={15} />
                      <span className="text-xs font-semibold text-muted-foreground">{detail.rating}/5</span>
                    </div>
                    {detail.reviewComment ? <p className="mt-1.5 text-[13px] italic text-muted-foreground">“{detail.reviewComment}”</p> : null}
                  </div>
                  {detail.reviewedAt ? <span className="text-[11px] text-muted-foreground">Reviewed {formatTimestamp(detail.reviewedAt)}</span> : null}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3.5">
                  <p className="text-sm text-muted-foreground">You haven&apos;t rated this consultation yet. Your feedback helps other patients choose confidently.</p>
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      setDetailOpen(false);
                      openReview(detail);
                    }}
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" /> Rate consultation
                  </Button>
                </div>
              )
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function PatientDashboardPage() {
  return (
    <RequireAuth roles={["user"]}>
      <PatientDashboardContent />
    </RequireAuth>
  );
}
