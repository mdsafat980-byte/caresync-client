"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles, Stethoscope, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AuthAside } from "@/components/auth/auth-aside";
import { GoogleButton } from "@/components/auth/google-button";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { dashboardPath, getQueryParam } from "@/lib/utils";

const DEMO_ACCOUNTS = [
  {
    role: "Patient",
    email: "patient@caresync.com",
    password: "Patient@1234",
    blurb: "Book visits, pay, download invoices & rate consultations",
    icon: UserRound,
  },
  {
    role: "Specialist (Doctor)",
    email: "doctor@caresync.com",
    password: "Doctor@1234",
    blurb: "Manage slots, patient queue, prescriptions & earnings",
    icon: Stethoscope,
  },
  {
    role: "Admin",
    email: "admin@caresync.com",
    password: "Admin@1234",
    blurb: "Verify doctors, audit users, payments, tickets & departments",
    icon: ShieldCheck,
  },
];

function safeRedirect(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.startsWith("/login") || value.startsWith("/register")) return null;
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const [redirect, setRedirect] = useState<string | null>(null);
  const [filledRole, setFilledRole] = useState<string | null>(null);

  useEffect(() => {
    setRedirect(safeRedirect(getQueryParam("redirect")));
  }, []);

  // Already signed in? Send straight to the dashboard (or the requested page).
  useEffect(() => {
    if (loading || !user || busy) return;
    router.replace(redirect || dashboardPath(user.role));
  }, [loading, user, busy, redirect, router]);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    if (!password) next.password = "Please enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const loggedIn = await login(email.trim(), password);
      const target = redirect || dashboardPath(loggedIn.role);
      router.replace(target);
    } catch {
      // auth-context already surfaces the error as a toast
      setBusy(false);
    }
  };

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    setFilledRole(account.role);
    toast.success(`${account.role} demo credentials filled — press “Sign in” to continue.`);
  };

  return (
    <div className="flex-1 bg-linear-to-b from-background via-background to-muted/40">
      <div className="container-page grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_1.02fr] lg:gap-12">
        <AuthAside
          eyebrow="Welcome back"
          title="Your care team is one secure sign-in away."
          subtitle="Pick up where you left off — upcoming consultations, prescriptions, invoices and saved specialists are all waiting in your CareSync dashboard."
        />

        <section className="mx-auto w-full max-w-lg py-2">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary dark:text-accent">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Secure patient portal
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-[34px]">Sign in to CareSync</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            New to CareSync?{" "}
            <Link
              href={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : "/register"}
              className="font-bold text-primary underline-offset-4 hover:underline dark:text-accent"
            >
              Create a free account
            </Link>
          </p>

          {redirect ? (
            <Alert tone="info" className="mt-5">
              Please sign in to continue to the page you requested.
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-[0_10px_40px_-24px_rgba(11,36,34,0.35)] sm:p-7">
            <GoogleButton redirectTo={redirect} />

            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" aria-hidden="true" /> or sign in with email <span className="h-px flex-1 bg-border" aria-hidden="true" />
            </div>

            <Field label="Email address" htmlFor="login-email" error={errors.email} required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  className="pl-10"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  aria-invalid={Boolean(errors.email)}
                  disabled={busy}
                />
              </div>
            </Field>

            <Field label="Password" htmlFor="login-password" error={errors.password} required>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pl-10 pr-11"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  aria-invalid={Boolean(errors.password)}
                  disabled={busy}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </Field>

            <Button type="submit" loading={busy} className="h-12 w-full text-[15px]">
              {busy ? "Signing in…" : "Sign in"}
              {!busy ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
            </Button>

            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              Your session is protected with a signed JWT. Never share your password — CareSync support will never ask for it.
            </p>
          </form>

          <div className="mt-7 rounded-3xl border border-dashed border-border bg-card/70 p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary-soft text-primary dark:text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-extrabold text-foreground">Explore with demo accounts</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Seeded for evaluation. Click a role to fill its credentials, then press Sign in.
            </p>
            <div className="mt-3.5 grid gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((account) => {
                const Icon = account.icon;
                const active = filledRole === account.role;
                return (
                  <button
                    key={account.role}
                    type="button"
                    onClick={() => fillDemo(account)}
                    disabled={busy}
                    title={account.blurb}
                    className={`group flex cursor-pointer flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all active:scale-[0.98] disabled:opacity-60 ${
                      active
                        ? "border-primary/60 bg-primary-soft shadow-sm"
                        : "border-border bg-background hover:border-primary/40 hover:bg-muted/50"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-primary dark:text-accent">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {account.role}
                    </span>
                    <span className="w-full truncate text-[11px] font-medium text-muted-foreground">{account.email}</span>
                    <span className="text-[10px] font-semibold text-muted-foreground/80 group-hover:text-foreground">Fill credentials →</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
