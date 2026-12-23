"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Info,
  Loader2,
  Lock,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  UserRound,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  PageLoader,
  StatusBadge,
  buttonClass,
} from "@/components/ui";
import { api } from "@/lib/api";
import { downloadInvoicePdf } from "@/lib/invoice";
import type { Appointment } from "@/lib/types";
import { cn, formatBDT, formatDateKey, formatTime, getQueryParam, labelize } from "@/lib/utils";

type Outcome = "success" | "fail" | "cancel";

interface InitResponse {
  gateway: "sslcommerz" | "demo";
  demo?: boolean;
  message?: string;
  data: { transactionId: string; amount: number; redirectUrl: string };
}

const METHODS = [
  { id: "card", label: "Card", hint: "Visa / Mastercard", icon: CreditCard },
  { id: "bkash", label: "bKash", hint: "Mobile wallet", icon: Smartphone },
  { id: "nagad", label: "Nagad", hint: "Mobile wallet", icon: Wallet },
] as const;

function DemoCheckout() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const appointmentId = Array.isArray(rawId) ? rawId[0] : rawId || "";

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [txn, setTxn] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Outcome | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("card");
  const [downloading, setDownloading] = useState(false);
  const initStarted = useRef(false);

  const loadAppointment = useCallback(async () => {
    if (!appointmentId) {
      setError("Invalid payment link — the appointment id is missing.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: Appointment }>(`/appointments/${appointmentId}`);
      setAppointment(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this booking. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    const existing = getQueryParam("txn");
    if (existing) {
      setTxn(existing);
      initStarted.current = true;
    }
    void loadAppointment();
  }, [loadAppointment]);

  const payable =
    !!appointment &&
    appointment.paymentStatus !== "paid" &&
    appointment.status !== "cancelled" &&
    appointment.status !== "completed";

  // If the transaction id is missing from the URL, open a fresh payment session.
  useEffect(() => {
    if (!appointment || !payable || txn || initStarted.current) return;
    initStarted.current = true;
    (async () => {
      try {
        const res = await api<InitResponse>("/payments/init", {
          method: "POST",
          body: { appointmentId },
        });
        if (res.gateway === "sslcommerz" && res.data?.redirectUrl) {
          window.location.assign(res.data.redirectUrl);
          return;
        }
        const nextTxn = res.data?.transactionId || "";
        if (!nextTxn) throw new Error("Could not start a payment session. Please try again from your dashboard.");
        setTxn(nextTxn);
        window.history.replaceState(null, "", `/payment/demo/${appointmentId}?txn=${encodeURIComponent(nextTxn)}`);
      } catch (err) {
        initStarted.current = false;
        setInitError(err instanceof Error ? err.message : "Could not start a payment session. Please try again.");
      }
    })();
  }, [appointment, payable, txn, appointmentId]);

  const handleOutcome = async (outcome: Outcome) => {
    if (!txn || busy) return;
    setBusy(outcome);
    try {
      const res = await api<{ redirectUrl?: string }>("/payments/demo/complete", {
        method: "POST",
        body: { appointmentId, transactionId: txn, outcome },
      });
      if (!res.redirectUrl) throw new Error("The payment response was incomplete. Please check your dashboard.");
      window.location.assign(res.redirectUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process the demo payment. Please try again.");
      setBusy(null);
    }
  };

  const handleInvoice = () => {
    if (!appointment) return;
    setDownloading(true);
    try {
      downloadInvoicePdf({ appointment, payment: appointment.payment || null });
      toast.success("Invoice downloaded as PDF.");
    } catch {
      toast.error("Could not generate the invoice PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 bg-background">
        <PageLoader label="Loading your secure checkout…" />
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="container-page flex flex-1 items-center justify-center py-16">
        <Card className="w-full max-w-lg p-6">
          <EmptyState
            icon={<XCircle className="h-6 w-6" aria-hidden="true" />}
            title="Checkout unavailable"
            description={error || "We couldn't find this booking."}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => void loadAppointment()} variant="outline">
                  Try again
                </Button>
                <Link href="/dashboard/patient" className={buttonClass("primary", "md")}>
                  Go to my dashboard
                </Link>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  const fee = Number(appointment.fee || 0);

  /* ---------------- Already settled / not payable states ---------------- */
  if (!payable) {
    const paid = appointment.paymentStatus === "paid";
    return (
      <div className="flex-1 bg-linear-to-b from-muted/30 via-background to-background">
        <div className="container-page flex flex-col items-center py-12 sm:py-16">
          <Card className="w-full max-w-xl overflow-hidden">
            <div className="flex flex-col items-center px-6 pb-6 pt-8 text-center sm:px-10">
              <span
                className={cn(
                  "inline-flex h-16 w-16 items-center justify-center rounded-full ring-8",
                  paid ? "bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300" : "bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:text-amber-300"
                )}
              >
                {paid ? <CheckCircle2 className="h-8 w-8" aria-hidden="true" /> : <Info className="h-8 w-8" aria-hidden="true" />}
              </span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
                {paid ? "This consultation is already paid" : appointment.status === "cancelled" ? "This booking was cancelled" : "This consultation is completed"}
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {paid
                  ? "No further payment is needed. Your receipt and invoice are available below and in your patient dashboard."
                  : appointment.status === "cancelled"
                    ? "The appointment was cancelled and the slot was released, so there is nothing to pay. You can book a new slot with any available specialist."
                    : "This consultation has already been completed. Any payment made is recorded in your payment history."}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <StatusBadge status={appointment.status} />
                <StatusBadge status={appointment.paymentStatus} />
                <Badge tone="neutral">
                  <ReceiptText className="h-3 w-3" aria-hidden="true" /> {appointment.bookingRef}
                </Badge>
              </div>

              <div className="mt-5 w-full rounded-2xl border border-border bg-muted/30 p-4 text-left text-sm">
                <div className="flex items-center gap-3">
                  <Avatar src={appointment.doctorImage} name={appointment.doctorName} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-bold text-foreground">{appointment.doctorName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {appointment.department} · {formatDateKey(appointment.dateKey)} · {formatTime(appointment.startTime)}
                    </p>
                  </div>
                  <span className="ml-auto font-extrabold text-foreground">{formatBDT(fee)}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5 border-t border-border px-6 py-5 sm:flex-row sm:flex-wrap sm:justify-center sm:px-10">
              {paid ? (
                <Button onClick={handleInvoice} loading={downloading} variant="outline">
                  {!downloading ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
                  {downloading ? "Preparing invoice…" : "Download invoice PDF"}
                </Button>
              ) : null}
              <Link href="/dashboard/patient" className={buttonClass("primary", "md")}>
                Go to my appointments <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {appointment.status === "cancelled" ? (
                <Link href="/specialists" className={buttonClass("outline", "md")}>
                  Book a new slot
                </Link>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  /* --------------------------- Demo checkout UI --------------------------- */
  return (
    <div className="flex-1 bg-linear-to-b from-muted/30 via-background to-background">
      <div className="container-page py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/patient"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to my appointments
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Secure checkout · 256-bit encrypted session
          </span>
        </div>

        <div className="mt-5 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> CareSync Demo Checkout
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Complete your consultation payment</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            Pay <span className="font-bold text-foreground">{formatBDT(fee)}</span> to lock your slot with{" "}
            <span className="font-bold text-foreground">{appointment.doctorName}</span>. Your appointment is confirmed the moment payment succeeds.
          </p>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* ------------------------- Booking summary ------------------------- */}
          <div className="space-y-5">
            <Card className="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Stethoscope className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Booking summary
              </h2>

              <div className="mt-4 flex items-start gap-4 rounded-2xl border border-border bg-muted/30 p-4">
                <Avatar src={appointment.doctorImage} name={appointment.doctorName} size="lg" className="rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-extrabold text-foreground">{appointment.doctorName}</p>
                  <p className="text-[13px] font-medium text-muted-foreground">
                    {appointment.designation || "Consultant Specialist"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="teal">{appointment.department}</Badge>
                    {appointment.bmdcRegNo ? <Badge tone="green">BMDC {appointment.bmdcRegNo}</Badge> : null}
                  </div>
                </div>
              </div>

              <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Date</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-foreground">
                    <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                    {formatDateKey(appointment.dateKey)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Time</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-foreground">
                    <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                    {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Consultation mode</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-foreground">
                    {appointment.mode === "online" ? (
                      <Video className="h-4 w-4 text-primary" aria-hidden="true" />
                    ) : (
                      <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    )}
                    {appointment.mode === "online" ? "Online video consultation" : "In-person clinic visit"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Booking reference</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-foreground">
                    <ReceiptText className="h-4 w-4 text-primary" aria-hidden="true" />
                    {appointment.bookingRef}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {appointment.mode === "online" ? "Consultation note" : "Clinic / chamber"}
                  </dt>
                  <dd className="mt-0.5 flex items-start gap-2 font-semibold text-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      {appointment.clinicName || "CareSync partner chamber"}
                      {appointment.clinicAddress ? <span className="block text-xs font-medium text-muted-foreground">{appointment.clinicAddress}</span> : null}
                    </span>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Patient</dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-foreground">
                    <span className="inline-flex items-center gap-2">
                      <UserRound className="h-4 w-4 text-primary" aria-hidden="true" /> {appointment.patientName}
                    </span>
                    {appointment.patientAge ? <span className="text-xs font-medium text-muted-foreground">{appointment.patientAge} yrs</span> : null}
                    {appointment.patientGender ? (
                      <span className="text-xs font-medium text-muted-foreground">{labelize(appointment.patientGender)}</span>
                    ) : null}
                  </dd>
                </div>
                {appointment.symptoms ? (
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Reason for visit</dt>
                    <dd className="mt-1 rounded-xl border border-border bg-background px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">
                      {appointment.symptoms}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </Card>

            <Alert tone="warning" title="Demo environment — no real money moves">
              SSLCommerz sandbox credentials are not configured on this server, so CareSync is using its built-in demo gateway. In production this page is
              replaced by SSLCommerz&apos;s hosted checkout (cards, bKash, Nagad, Rocket &amp; internet banking). The settlement, slot-locking, receipt and
              refund logic behind these buttons is the same code path used by real gateway callbacks.
            </Alert>
          </div>

          {/* --------------------------- Payment card --------------------------- */}
          <Card className="overflow-hidden lg:sticky lg:top-24">
            <div className="relative overflow-hidden bg-linear-to-br from-teal-700 via-teal-800 to-emerald-950 px-5 py-5 text-white sm:px-6">
              <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-teal-400/25 blur-2xl" aria-hidden="true" />
              <div className="relative flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-100/80">Amount payable</p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatBDT(fee)}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide backdrop-blur">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Demo secure pay
                </span>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              {/* Payment methods */}
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Choose a payment method</p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        aria-pressed={active}
                        disabled={Boolean(busy)}
                        className={cn(
                          "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border px-2 py-3 text-center transition-all active:scale-[0.97] disabled:opacity-60",
                          active ? "border-primary bg-primary-soft ring-2 ring-primary/20" : "border-border bg-background hover:border-primary/40"
                        )}
                      >
                        <Icon className={cn("h-5 w-5", active ? "text-primary dark:text-accent" : "text-muted-foreground")} aria-hidden="true" />
                        <span className="text-xs font-bold text-foreground">{m.label}</span>
                        <span className="text-[10px] leading-tight text-muted-foreground">{m.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fee breakdown */}
              <dl className="space-y-2.5 rounded-2xl border border-border bg-muted/30 p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Consultation fee <span className="text-xs">({appointment.department})</span>
                  </dt>
                  <dd className="font-bold text-foreground">{formatBDT(fee)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Platform booking fee</dt>
                  <dd className="font-bold text-emerald-600 dark:text-emerald-300">Free</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">VAT on platform service</dt>
                  <dd className="font-semibold text-muted-foreground">Included</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
                  <dt className="text-[15px] font-extrabold text-foreground">Total payable</dt>
                  <dd className="text-xl font-extrabold text-primary dark:text-accent">{formatBDT(fee)}</dd>
                </div>
              </dl>

              {initError ? (
                <Alert tone="danger" title="Couldn't open a payment session">
                  {initError}
                  <button
                    type="button"
                    onClick={() => {
                      setInitError(null);
                      initStarted.current = false;
                      setTxn("");
                    }}
                    className="ml-1 cursor-pointer font-bold underline underline-offset-2"
                  >
                    Try again
                  </button>
                </Alert>
              ) : !txn ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm font-medium text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" /> Preparing your payment session…
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-muted-foreground">Transaction ID</span>
                    <span className="truncate font-mono font-bold text-foreground">{txn}</span>
                  </div>

                  <div className="space-y-2.5">
                    <Button
                      onClick={() => void handleOutcome("success")}
                      loading={busy === "success"}
                      disabled={Boolean(busy)}
                      className="h-13 w-full text-[15px]"
                    >
                      {busy !== "success" ? <Lock className="h-4 w-4" aria-hidden="true" /> : null}
                      {busy === "success" ? "Processing payment…" : `Pay ${formatBDT(fee)} securely`}
                    </Button>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Button variant="outline" onClick={() => void handleOutcome("fail")} loading={busy === "fail"} disabled={Boolean(busy)}>
                        {busy !== "fail" ? <XCircle className="h-4 w-4 text-rose-500" aria-hidden="true" /> : null}
                        {busy === "fail" ? "Simulating…" : "Simulate failure"}
                      </Button>
                      <Button variant="outline" onClick={() => void handleOutcome("cancel")} loading={busy === "cancel"} disabled={Boolean(busy)}>
                        {busy !== "cancel" ? <Ban className="h-4 w-4 text-amber-500" aria-hidden="true" /> : null}
                        {busy === "cancel" ? "Cancelling…" : "Cancel checkout"}
                      </Button>
                    </div>
                  </div>

                  <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">Testing tip:</span> choose Pay to confirm the booking, Simulate failure to test the
                    failed-payment flow, or Cancel checkout to release the slot. Every outcome is recorded in your payment history.
                  </p>
                </>
              )}

              <p className="flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                This is a demonstration gateway — no card details are requested and no real charge is made. CareSync never stores full payment credentials.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function DemoCheckoutPage() {
  return (
    <RequireAuth roles={["user"]}>
      <DemoCheckout />
    </RequireAuth>
  );
}
