"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AuthAside } from "@/components/auth/auth-aside";
import { GoogleButton } from "@/components/auth/google-button";
import { Button, Field, Input, Select, buttonClass } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { CITIES, SPECIALTIES } from "@/lib/content";
import type { Department } from "@/lib/types";
import { cn, dashboardPath, getQueryParam } from "@/lib/utils";

type RegisterRole = "user" | "operator";

const PASSWORD_RULES = [
  { key: "length", label: "At least 6 characters", test: (v: string) => v.length >= 6 },
  { key: "upper", label: "One uppercase letter (A–Z)", test: (v: string) => /[A-Z]/.test(v) },
  { key: "lower", label: "One lowercase letter (a–z)", test: (v: string) => /[a-z]/.test(v) },
];

interface FormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  city: string;
  department: string;
  clinicName: string;
  consultationFee: string;
  bmdcRegNo: string;
}

const INITIAL_FORM: FormState = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  city: "",
  department: "",
  clinicName: "",
  consultationFee: "1000",
  bmdcRegNo: "",
};

type FormErrors = Partial<Record<keyof FormState, string>>;

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const [role, setRole] = useState<RegisterRole>("user");
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [redirect, setRedirect] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(SPECIALTIES);

  useEffect(() => {
    const raw = getQueryParam("redirect");
    if (raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login") && !raw.startsWith("/register")) {
      setRedirect(raw);
    }
    if (getQueryParam("role") === "operator") {
      setRole("operator");
      toast.info("Registering as a specialist? Your profile goes live after admin verification.");
    }

    let active = true;
    api<{ data: Department[] }>("/departments", { token: null })
      .then((res) => {
        if (!active) return;
        const names = (res.data || []).map((d) => d.name).filter(Boolean);
        if (names.length) setDepartments(names);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Already signed in? No need to register again.
  useEffect(() => {
    if (loading || !user || busy) return;
    router.replace(redirect || dashboardPath(user.role));
  }, [loading, user, busy, redirect, router]);

  const passwordChecks = useMemo(() => PASSWORD_RULES.map((rule) => ({ ...rule, ok: rule.test(form.password) })), [form.password]);
  const passwordValid = passwordChecks.every((c) => c.ok);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const next: FormErrors = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Please enter a valid email address.";
    if (!passwordValid) next.password = "Password must be at least 6 characters and include uppercase and lowercase letters.";
    if (!form.confirmPassword) next.confirmPassword = "Please re-enter your password.";
    else if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match.";
    if (form.phone.trim() && !/^[+0-9\s-]{6,20}$/.test(form.phone.trim())) next.phone = "Enter a valid phone number (e.g. +880 1712-345678).";
    if (role === "operator") {
      if (!form.department) next.department = "Please choose your department / specialty.";
      const fee = Number(form.consultationFee);
      if (form.consultationFee === "" || Number.isNaN(fee) || fee < 0) next.consultationFee = "Enter a valid consultation fee (0 or more).";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted fields before continuing.");
      return;
    }
    setBusy(true);
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role,
        phone: form.phone.trim() || undefined,
        city: form.city || undefined,
        ...(role === "operator"
          ? {
              department: form.department,
              clinicName: form.clinicName.trim() || undefined,
              consultationFee: Number(form.consultationFee),
              bmdcRegNo: form.bmdcRegNo.trim() || undefined,
            }
          : {}),
      });
      const target = redirect || dashboardPath(created.role);
      router.replace(target);
    } catch {
      // auth-context already shows the API error as a toast
      setBusy(false);
    }
  };

  const roleOptions: { value: RegisterRole; title: string; text: string; icon: typeof UserRound }[] = [
    { value: "user", title: "I'm a Patient", text: "Book specialists & manage my care", icon: UserRound },
    { value: "operator", title: "I'm a Doctor / Clinic", text: "Offer consultations on CareSync", icon: Stethoscope },
  ];

  return (
    <div className="flex-1 bg-linear-to-b from-background via-background to-muted/40">
      <div className="container-page grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_1.02fr] lg:gap-12">
        <AuthAside
          eyebrow="Join CareSync"
          title="Specialist care, without the waiting room."
          subtitle="Create a free patient account in under a minute, or apply as a specialist and reach patients across Bangladesh once your BMDC documents are verified."
        />

        <section className="mx-auto w-full max-w-xl py-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-[34px]">Create your CareSync account</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Already have an account?{" "}
            <Link
              href={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}
              className="font-bold text-primary underline-offset-4 hover:underline dark:text-accent"
            >
              Sign in instead
            </Link>
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-[0_10px_40px_-24px_rgba(11,36,34,0.35)] sm:p-7">
            <GoogleButton redirectTo={redirect} label="Sign up with Google" />
            <p className="-mt-2 text-center text-[11px] text-muted-foreground">Google sign-up creates a patient account instantly.</p>

            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" aria-hidden="true" /> or register with email <span className="h-px flex-1 bg-border" aria-hidden="true" />
            </div>

            {/* Role selector */}
            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold text-foreground">I want to join as</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {roleOptions.map((option) => {
                  const Icon = option.icon;
                  const selected = role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setRole(option.value);
                        setErrors({});
                      }}
                      aria-pressed={selected}
                      disabled={busy}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] disabled:opacity-60",
                        selected
                          ? "border-primary bg-primary-soft shadow-sm ring-2 ring-primary/20"
                          : "border-border bg-background hover:border-primary/40"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-foreground">{option.title}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{option.text}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="reg-name" error={errors.name} required className="sm:col-span-2">
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="reg-name"
                    name="name"
                    autoComplete="name"
                    placeholder={role === "operator" ? "Dr. Ayesha Siddiqua" : "e.g. Tanvir Ahmed"}
                    className="pl-10"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    disabled={busy}
                  />
                </div>
              </Field>

              <Field label="Email address" htmlFor="reg-email" error={errors.email} required className="sm:col-span-2">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="reg-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="pl-10"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    disabled={busy}
                  />
                </div>
              </Field>

              <Field label="Phone (optional)" htmlFor="reg-phone" error={errors.phone}>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+880 1712-345678"
                    className="pl-10"
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    disabled={busy}
                  />
                </div>
              </Field>

              <Field label="City (optional)" htmlFor="reg-city">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Select
                    id="reg-city"
                    name="city"
                    className="pl-10"
                    value={form.city}
                    onChange={(e) => setField("city", e.target.value)}
                    disabled={busy}
                  >
                    <option value="">Select your city</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </Select>
                </div>
              </Field>
            </div>

            {role === "operator" ? (
              <div className="space-y-4 rounded-2xl border border-primary/20 bg-primary-soft/40 p-4">
                <div className="flex items-start gap-2.5">
                  <BadgeCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">Specialist verification:</span> your profile stays hidden from patients until an
                    admin reviews your BMDC details. You can add licence &amp; certificate documents after registering.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Department / Specialty" htmlFor="reg-department" error={errors.department} required>
                    <Select
                      id="reg-department"
                      name="department"
                      value={form.department}
                      onChange={(e) => setField("department", e.target.value)}
                      aria-invalid={Boolean(errors.department)}
                      disabled={busy}
                    >
                      <option value="">Select department</option>
                      {departments.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Consultation fee (BDT)" htmlFor="reg-fee" error={errors.consultationFee} required>
                    <div className="relative">
                      <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="reg-fee"
                        name="consultationFee"
                        type="number"
                        min={0}
                        step={50}
                        inputMode="numeric"
                        placeholder="1000"
                        className="pl-10"
                        value={form.consultationFee}
                        onChange={(e) => setField("consultationFee", e.target.value)}
                        aria-invalid={Boolean(errors.consultationFee)}
                        disabled={busy}
                      />
                    </div>
                  </Field>
                  <Field label="Clinic / Chamber name" htmlFor="reg-clinic" hint="Shown on your public profile">
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="reg-clinic"
                        name="clinicName"
                        placeholder="e.g. Square Hospital, Dhanmondi"
                        className="pl-10"
                        value={form.clinicName}
                        onChange={(e) => setField("clinicName", e.target.value)}
                        disabled={busy}
                      />
                    </div>
                  </Field>
                  <Field label="BMDC registration no." htmlFor="reg-bmdc" hint="You can update this later">
                    <Input
                      id="reg-bmdc"
                      name="bmdcRegNo"
                      placeholder="e.g. A-58231"
                      value={form.bmdcRegNo}
                      onChange={(e) => setField("bmdcRegNo", e.target.value)}
                      disabled={busy}
                    />
                  </Field>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Password" htmlFor="reg-password" error={errors.password} required>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="reg-password"
                    name="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    className="pl-10 pr-11"
                    value={form.password}
                    onChange={(e) => setField("password", e.target.value)}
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

              <Field label="Confirm password" htmlFor="reg-confirm" error={errors.confirmPassword} required>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="reg-confirm"
                    name="confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    className="pl-10"
                    value={form.confirmPassword}
                    onChange={(e) => setField("confirmPassword", e.target.value)}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    disabled={busy}
                  />
                </div>
              </Field>
            </div>

            {/* Live password requirements */}
            <div className="rounded-2xl border border-border bg-muted/35 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Password requirements</p>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-3">
                {passwordChecks.map((rule) => (
                  <li
                    key={rule.key}
                    className={cn("flex items-center gap-1.5 text-xs font-medium", rule.ok ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}
                  >
                    {rule.ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />}
                    {rule.label}
                  </li>
                ))}
              </ul>
              {form.password && form.confirmPassword && form.password !== form.confirmPassword ? (
                <p className="mt-2 text-xs font-medium text-danger">Passwords don&apos;t match yet.</p>
              ) : null}
            </div>

            <Button type="submit" loading={busy} className="h-12 w-full text-[15px]">
              {busy ? "Creating your account…" : role === "operator" ? "Apply as a specialist" : "Create patient account"}
              {!busy ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
            </Button>

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              By creating an account you agree to use CareSync responsibly. CareSync does not provide emergency care — in an emergency call{" "}
              <span className="font-bold text-foreground">999</span>.
            </p>

            {user ? (
              <Link href={dashboardPath(user.role)} className={buttonClass("outline", "md", "w-full")}>
                Continue to my dashboard
              </Link>
            ) : null}
          </form>
        </section>
      </div>
    </div>
  );
}
