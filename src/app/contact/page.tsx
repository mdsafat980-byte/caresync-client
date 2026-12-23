"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  Send,
  Siren,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { Alert, Button, Card, Field, Textarea, buttonClass, inputClass } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { SUPPORT_CHANNELS } from "@/lib/content";
import { formatTimestamp } from "@/lib/utils";

const CHANNEL_ICONS: Record<string, LucideIcon> = { PhoneCall, Siren, Mail, MessageCircle };

interface ContactResponse {
  message: string;
  data: { ticketRef: string; status: string; createdAt: string };
}

const EMPTY_FORM = { name: "", email: "", subject: "", message: "" };

export default function ContactPage() {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof EMPTY_FORM, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<ContactResponse["data"] | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || user.name,
      email: prev.email || user.email,
    }));
  }, [user]);

  const setField = (key: keyof typeof EMPTY_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<keyof typeof EMPTY_FORM, string>> = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Please enter a valid email address.";
    if (form.subject.trim().length < 3) next.subject = "Please add a short subject.";
    if (form.message.trim().length < 10) next.message = "Please describe your issue in at least 10 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api<ContactResponse>("/contact", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        },
        token: null,
      });
      setTicket(res.data);
      toast.success(res.message || "Your support ticket has been created.");
      setForm({ ...EMPTY_FORM, name: user?.name || "", email: user?.email || "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1">
      {/* Header */}
      <section className="mesh-bg relative overflow-hidden border-b border-border/70">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-foreground">Contact &amp; Support</span>
          </nav>
          <div className="mt-4 max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              We&apos;re here to <span className="text-primary">help</span>
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Questions about a booking, payment, refund or your account? Send us a message and our care team will get
              back to you within 24 hours — or reach us instantly through the hotlines below.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-10 sm:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Form */}
          <Card className="p-6 sm:p-8">
            {ticket ? (
              <div className="flex flex-col items-center py-6 text-center">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">Message received</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Thank you for reaching out. Our care team has received your message and will reply to your email within
                  24 hours.
                </p>
                <div className="mt-6 w-full max-w-sm rounded-2xl border border-primary/20 bg-primary-soft/60 p-4 text-left">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-primary dark:text-accent">
                    <Ticket className="h-3.5 w-3.5" aria-hidden="true" /> Support ticket
                  </p>
                  <p className="mt-1.5 text-xl font-extrabold tracking-tight text-foreground">{ticket.ticketRef}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Created {formatTimestamp(ticket.createdAt)} · Status: {ticket.status === "open" ? "Open" : ticket.status}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Keep this reference handy when you contact us about this request.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button variant="outline" onClick={() => setTicket(null)}>
                    Send another message
                  </Button>
                  <Link href="/dashboard/patient" className={buttonClass("primary", "md")}>
                    Go to my dashboard
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-extrabold tracking-tight text-foreground">Send us a message</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Fill in the form and we&apos;ll create a support ticket for you. Fields marked with * are required.
                </p>
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="contact-name" required error={errors.name}>
                      <input
                        id="contact-name"
                        value={form.name}
                        onChange={(e) => setField("name", e.target.value)}
                        placeholder="e.g. Sadia Islam"
                        autoComplete="name"
                        className={inputClass}
                        aria-invalid={Boolean(errors.name)}
                      />
                    </Field>
                    <Field label="Email address" htmlFor="contact-email" required error={errors.email}>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setField("email", e.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        className={inputClass}
                        aria-invalid={Boolean(errors.email)}
                      />
                    </Field>
                  </div>
                  <Field label="Subject" htmlFor="contact-subject" required error={errors.subject}>
                    <input
                      id="contact-subject"
                      value={form.subject}
                      onChange={(e) => setField("subject", e.target.value)}
                      placeholder="e.g. Refund status for booking CS-8F3K2A"
                      className={inputClass}
                      aria-invalid={Boolean(errors.subject)}
                    />
                  </Field>
                  <Field
                    label="Message"
                    htmlFor="contact-message"
                    required
                    error={errors.message}
                    hint={`${form.message.trim().length}/3000 characters — please don't include sensitive medical details.`}
                  >
                    <Textarea
                      id="contact-message"
                      rows={6}
                      maxLength={3000}
                      value={form.message}
                      onChange={(e) => setField("message", e.target.value)}
                      placeholder="Tell us what happened and how we can help…"
                      aria-invalid={Boolean(errors.message)}
                    />
                  </Field>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      By submitting, you agree to be contacted by our support team about this request.
                    </p>
                    <Button type="submit" size="lg" loading={submitting} className="shrink-0">
                      {!submitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
                      {submitting ? "Sending…" : "Submit request"}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </Card>

          {/* Channels + map */}
          <div className="space-y-5">
            <Alert tone="danger" title="Medical emergency?" icon={<Siren className="h-4.5 w-4.5" aria-hidden="true" />}>
              CareSync does not provide emergency services. If you or someone else is experiencing chest pain, breathing
              difficulty, severe bleeding or any life-threatening symptom, call <strong>999</strong> or go to the nearest
              emergency department immediately.
            </Alert>

            <div className="grid gap-4 sm:grid-cols-2">
              {SUPPORT_CHANNELS.map((channel) => {
                const Icon = CHANNEL_ICONS[channel.icon] || PhoneCall;
                const isPhone = /^[+\d][\d\s-]+$/.test(channel.detail);
                return (
                  <Card key={channel.title} className="flex h-full flex-col p-5">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3.5 text-sm font-extrabold text-foreground">{channel.title}</h3>
                    {isPhone ? (
                      <a href={`tel:${channel.detail.replace(/[^\d+]/g, "")}`} className="mt-1 text-lg font-extrabold tracking-tight text-primary hover:underline dark:text-accent">
                        {channel.detail}
                      </a>
                    ) : (
                      <a href={`mailto:${channel.detail}`} className="mt-1 break-all text-[15px] font-extrabold tracking-tight text-primary hover:underline dark:text-accent">
                        {channel.detail}
                      </a>
                    )}
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">{channel.note}</p>
                  </Card>
                );
              })}
            </div>

            <Card className="overflow-hidden">
              <div className="flex items-start gap-3 p-5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-accent">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-foreground">CareSync Health Hub</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    House 12, Road 5, Gulshan 2, Dhaka 1212, Bangladesh
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/80">
                    <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Saturday–Thursday · 9:00 AM – 10:00 PM (BST)
                  </p>
                </div>
              </div>
              <div className="h-64 w-full border-t border-border bg-muted">
                <iframe
                  title="CareSync Health Hub location — Gulshan 2, Dhaka"
                  src="https://www.google.com/maps?q=Gulshan+2,+Dhaka,+Bangladesh&z=14&output=embed"
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
