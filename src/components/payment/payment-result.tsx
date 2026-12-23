"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  MapPin,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Video,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, Avatar, Badge, Button, Card, StatusBadge, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { downloadInvoicePdf } from "@/lib/invoice";
import type { Appointment, Payment } from "@/lib/types";
import { formatBDT, formatDateKey, formatTime, formatTimestamp, labelize } from "@/lib/utils";

export type PaymentResultKind = "success" | "fail" | "cancel";

interface PaymentsResponse {
  data: Payment[];
  summary: { totalTransactions: number; paidTotal: number };
}

/**
 * Shared result screen for the SSLCommerz callbacks and the built-in demo gateway.
 * Reads `txn` (transaction id) and `ref` (booking reference) from the URL.
 */
export function PaymentResult({ kind }: { kind: PaymentResultKind }) {
  const [txn, setTxn] = useState("");
  const [ref, setRef] = useState("");
  const [paramLoaded, setParamLoaded] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(kind === "success");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTxn(params.get("txn") || "");
    setRef(params.get("ref") || "");
    setParamLoaded(true);
  }, []);

  const lookupPayment = useCallback(async (transactionId: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api<PaymentsResponse>("/payments/my");
      const found = (res.data || []).find((p) => p.transactionId === transactionId) || null;
      setPayment(found);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load your payment details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!paramLoaded || !txn) return;
    void lookupPayment(txn);
  }, [paramLoaded, txn, lookupPayment]);

  const handleDownloadInvoice = async () => {
    if (!payment) return;
    setDownloading(true);
    try {
      const res = await api<{ data: Appointment }>(`/appointments/${payment.appointmentId}`);
      downloadInvoicePdf({ appointment: res.data, payment });
      toast.success("Invoice downloaded as PDF.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate the invoice PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const appointment = payment?.appointment || null;

  /* ----------------------------- Copy & visuals ---------------------------- */
  const config = {
    success: {
      icon: CheckCircle2,
      iconWrap: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 ring-emerald-500/20",
      pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      eyebrow: "Payment successful",
      title: "Your consultation is confirmed!",
      subtitle:
        "We've received your payment and locked your slot. Your specialist can now see your booking in their patient queue.",
    },
    fail: {
      icon: XCircle,
      iconWrap: "bg-rose-500/12 text-rose-600 dark:text-rose-300 ring-rose-500/20",
      pill: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
      eyebrow: "Payment failed",
      title: "Your payment didn't go through",
      subtitle:
        "No money was taken from your account. The slot was released so another patient could book it, and your appointment was cancelled automatically.",
    },
    cancel: {
      icon: Ban,
      iconWrap: "bg-amber-500/12 text-amber-600 dark:text-amber-300 ring-amber-500/20",
      pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
      eyebrow: "Checkout cancelled",
      title: "Checkout cancelled — nothing was charged",
      subtitle:
        "Your reservation was cancelled and the slot is available again. Whenever you're ready, you can pick a time and book again.",
    },
  }[kind];

  const Icon = config.icon;

  return (
    <div className="flex-1 bg-linear-to-b from-muted/30 via-background to-background">
      <div className="container-page flex flex-col items-center py-10 sm:py-14">
        <div className="w-full max-w-2xl">
          {/* Result banner */}
          <Card className="overflow-hidden">
            <div className="relative flex flex-col items-center px-6 pb-7 pt-9 text-center sm:px-10">
              <span className={`inline-flex h-18 w-18 items-center justify-center rounded-full ring-8 ${config.iconWrap}`}>
                <Icon className="h-9 w-9" aria-hidden="true" />
              </span>
              <span className={`mt-5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ${config.pill}`}>
                {config.eyebrow}
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{config.title}</h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{config.subtitle}</p>

              {(ref || txn) && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {ref ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
                      <ReceiptText className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Booking Ref: {ref}
                    </span>
                  ) : null}
                  {txn ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
                      <CreditCard className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Txn: {txn}
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            {/* Payment + appointment receipt */}
            {txn ? (
              <div className="border-t border-border bg-muted/25 px-6 py-6 sm:px-10">
                {loading ? (
                  <div className="flex flex-col items-center gap-2 py-4 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                    <p className="text-sm font-medium text-muted-foreground">Fetching your verified payment record…</p>
                  </div>
                ) : loadError ? (
                  <Alert tone="warning" title="We couldn't load your receipt">
                    {loadError}{" "}
                    <button type="button" onClick={() => void lookupPayment(txn)} className="cursor-pointer font-bold underline underline-offset-2">
                      Try again
                    </button>
                  </Alert>
                ) : payment ? (
                  <div className="space-y-5">
                    {/* Doctor / appointment */}
                    {appointment ? (
                      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={payment.doctorName} size="lg" className="rounded-2xl" />
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-base font-extrabold text-foreground">
                              {payment.doctorName || "CareSync Specialist"}
                              {appointment.department ? <Badge tone="teal">{appointment.department}</Badge> : null}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
                              {appointment.dateKey ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                  {formatDateKey(appointment.dateKey)}
                                </span>
                              ) : null}
                              {appointment.startTime ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                  {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
                                </span>
                              ) : null}
                              {appointment.mode ? (
                                <span className="inline-flex items-center gap-1.5">
                                  {appointment.mode === "online" ? <Video className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> : <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
                                  {appointment.mode === "online" ? "Online video consultation" : appointment.clinicName || "In-person visit"}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        {appointment.status ? <StatusBadge status={appointment.status} className="self-start sm:self-center" /> : null}
                      </div>
                    ) : null}

                    {/* Receipt table */}
                    <dl className="grid gap-x-6 gap-y-3.5 rounded-2xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Amount</dt>
                        <dd className="mt-0.5 text-lg font-extrabold text-foreground">{formatBDT(payment.amount)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Payment status</dt>
                        <dd className="mt-1">
                          <StatusBadge status={payment.status} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Transaction ID</dt>
                        <dd className="mt-0.5 break-all font-semibold text-foreground">{payment.transactionId}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Gateway</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {payment.gateway === "sslcommerz" ? "SSLCommerz Secure Gateway" : "CareSync Demo Checkout"}
                          {payment.cardBrand ? ` · ${payment.cardBrand}` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Booking reference</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">{payment.bookingRef}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                          {payment.paidAt ? "Paid on" : "Created on"}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {formatTimestamp(payment.paidAt || payment.createdAt)}
                        </dd>
                      </div>
                    </dl>

                    {kind === "success" && appointment?.mode === "online" ? (
                      <Alert tone="info">
                        <span className="font-semibold">Joining your online consultation:</span> at the scheduled time, open this dashboard and
                        start your visit from the appointment card. Your specialist will review your symptoms and share a digital prescription here.
                      </Alert>
                    ) : null}
                    {kind === "success" && appointment?.mode === "in-person" ? (
                      <Alert tone="info">
                        <span className="font-semibold">Before your visit:</span> arrive 10 minutes early at{" "}
                        {appointment.clinicName || "the specialist's chamber"}
                        {appointment.clinicAddress ? `, ${appointment.clinicAddress}` : ""}. Carry a valid photo ID and any previous reports.
                      </Alert>
                    ) : null}
                    {kind === "fail" && payment && payment.status === "unpaid" ? (
                      <Alert tone="warning">
                        This transaction is still being reconciled with the gateway. Refresh in a moment — if any amount was debited, it will be
                        automatically reversed to your original payment method.
                      </Alert>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-3 text-center">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {kind === "success"
                        ? "We couldn't find a local payment record for this transaction yet. If you just completed checkout, wait a few seconds and refresh this page."
                        : "No matching payment record was found for this reference. If you need help, contact support with your transaction ID."}
                    </p>
                    <Button variant="outline" size="sm" onClick={() => void lookupPayment(txn)}>
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh payment status
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-t border-border bg-muted/25 px-6 py-5 text-center text-sm text-muted-foreground sm:px-10">
                {kind === "success"
                  ? "Your payment confirmation details are available in your patient dashboard under Payment History."
                  : "You can review your previous payment attempts in your patient dashboard under Payment History."}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2.5 border-t border-border px-6 py-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:px-10">
              {kind === "success" ? (
                <>
                  {payment ? (
                    <Button onClick={handleDownloadInvoice} loading={downloading}>
                      {!downloading ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
                      {downloading ? "Preparing invoice…" : "Download invoice PDF"}
                    </Button>
                  ) : null}
                  <Link href="/dashboard/patient" className={buttonClass(payment ? "outline" : "primary", "md")}>
                    Go to my appointments <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/specialists" className={buttonClass("ghost", "md")}>
                    Book another specialist
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/specialists" className={buttonClass("primary", "md")}>
                    Find another available slot <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/dashboard/patient" className={buttonClass("outline", "md")}>
                    Go to my dashboard
                  </Link>
                  <Link href="/contact" className={buttonClass("ghost", "md")}>
                    Need help? Contact support
                  </Link>
                </>
              )}
            </div>
          </Card>

          {/* Trust footnotes */}
          <div className="mt-6 flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Payments are verified server-side and stored securely. CareSync never stores your full card number.
            </p>
            <p className="inline-flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              CareSync does not provide emergency services. In an emergency, call 999 or visit the nearest emergency department.
            </p>
          </div>

          {kind !== "success" && payment ? (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Payment record status: <span className="font-bold text-foreground">{labelize(payment.status)}</span>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

