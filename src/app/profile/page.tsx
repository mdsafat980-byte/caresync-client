"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Camera,
  Check,
  CircleAlert,
  ExternalLink,
  FileText,
  ImageUp,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageLoader,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { CITIES, SPECIALTIES } from "@/lib/content";
import type { Department, DoctorProfile, User } from "@/lib/types";
import { cn, dashboardPath, formatShortDate, parseListInput, titleForRole } from "@/lib/utils";

const IMGBB_API_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY || "";
const MAX_IMAGE_MB = 5;

/* -------------------------------------------------------------------------- */
/*  Image upload helper (ImgBB hosting API)                                    */
/* -------------------------------------------------------------------------- */
async function uploadImageToImgbb(file: File): Promise<string> {
  if (!IMGBB_API_KEY) throw new Error("Image hosting isn't configured. Paste an image URL instead.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file (JPG, PNG or WebP).");
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(`Please choose an image smaller than ${MAX_IMAGE_MB} MB.`);

  const body = new FormData();
  body.append("image", file);
  body.append("name", `caresync-${Date.now()}`);

  let response: Response;
  try {
    response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`, {
      method: "POST",
      body,
    });
  } catch {
    throw new Error("Could not reach the image host. Check your connection or paste an image URL instead.");
  }

  const payload = (await response.json().catch(() => null)) as
    | { success?: boolean; data?: { url?: string; display_url?: string }; error?: { message?: string } }
    | null;
  const url = payload?.data?.url || payload?.data?.display_url;
  if (!response.ok || !payload?.success || !url) {
    throw new Error(payload?.error?.message || "Image upload failed. Please try another image or paste a URL.");
  }
  return url;
}

function ImageUrlField({
  id,
  label,
  value,
  onChange,
  disabled,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgbb(file);
      onChange(url);
      toast.success("Image uploaded and attached. Remember to save your changes.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled || uploading}
        />
        {IMGBB_API_KEY ? (
          <>
            <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} aria-label={`Upload ${label}`} />
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              loading={uploading}
              disabled={disabled}
              className="shrink-0"
            >
              {!uploading ? <ImageUp className="h-4 w-4" aria-hidden="true" /> : null}
              {uploading ? "Uploading…" : "Upload image"}
            </Button>
          </>
        ) : null}
      </div>
      {!IMGBB_API_KEY ? (
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Direct uploads are disabled because <code className="rounded bg-muted px-1">NEXT_PUBLIC_IMGBB_API_KEY</code> isn&apos;t set. Paste a public image
          URL, or add the key to enable ImgBB uploads.
        </p>
      ) : null}
    </Field>
  );
}

/* -------------------------------------------------------------------------- */
/*  Personal information tab                                                   */
/* -------------------------------------------------------------------------- */
function PersonalInfoTab() {
  const { user, refreshUser, updateUser } = useAuth();
  const [form, setForm] = useState({ name: "", phone: "", city: "", address: "", bio: "", image: "" });
  const [errors, setErrors] = useState<Partial<Record<"name" | "image", string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || "",
      phone: user.phone || "",
      city: user.city || "",
      address: user.address || "",
      bio: user.bio || "",
      image: user.image || "",
    });
  }, [user]);

  if (!user) return null;

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const dirty =
    form.name !== (user.name || "") ||
    form.phone !== (user.phone || "") ||
    form.city !== (user.city || "") ||
    form.address !== (user.address || "") ||
    form.bio !== (user.bio || "") ||
    form.image !== (user.image || "");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters.";
    const image = form.image.trim();
    if (image && !/^https?:\/\/\S+$/i.test(image)) next.image = "Enter a valid image URL starting with http:// or https://";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await api<{ message: string; user: User }>("/auth/me", {
        method: "PUT",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          city: form.city.trim(),
          address: form.address.trim(),
          bio: form.bio.trim(),
          image,
        },
      });
      updateUser(res.user);
      if (res.user.role === "operator") await refreshUser();
      toast.success(res.message || "Profile updated successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
          <Camera className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Profile photo
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">A clear, friendly photo helps specialists recognise you. Stored securely on ImgBB.</p>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2">
            <Avatar src={form.image || null} name={form.name || user.name} size="xl" className="h-28 w-28 rounded-3xl text-3xl" />
            <Badge tone="teal">{titleForRole(user.role)}</Badge>
          </div>
          <div className="flex-1 space-y-3">
            <ImageUrlField
              id="profile-image"
              label="Profile image URL"
              value={form.image}
              onChange={(url) => setField("image", url)}
              disabled={saving}
              hint={
                IMGBB_API_KEY
                  ? `Upload a JPG, PNG or WebP up to ${MAX_IMAGE_MB} MB, or paste any public image URL.`
                  : undefined
              }
            />
            {errors.image ? <p className="text-xs font-medium text-danger">{errors.image}</p> : null}
            {form.image ? (
              <button
                type="button"
                onClick={() => setField("image", "")}
                className="cursor-pointer text-xs font-semibold text-danger underline-offset-4 hover:underline"
              >
                Remove photo
              </button>
            ) : null}
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
          <UserRound className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Basic details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">These details appear on your bookings and prescriptions.</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="profile-name" error={errors.name} required>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="profile-name"
                name="name"
                autoComplete="name"
                className="pl-10"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
                disabled={saving}
              />
            </div>
          </Field>

          <Field label="Email address" htmlFor="profile-email" hint="Email is used for sign-in and cannot be changed here.">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="profile-email" type="email" value={user.email} readOnly disabled className="cursor-not-allowed bg-muted/50 pl-10" />
            </div>
          </Field>

          <Field label="Phone number" htmlFor="profile-phone">
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="profile-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+880 1712-345678"
                className="pl-10"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                disabled={saving}
              />
            </div>
          </Field>

          <Field label="City" htmlFor="profile-city">
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Select
                id="profile-city"
                name="city"
                className="pl-10"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                disabled={saving}
              >
                <option value="">Select your city</option>
                {[...new Set([...(form.city ? [form.city] : []), ...CITIES])].map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Address" htmlFor="profile-address" className="sm:col-span-2">
            <Input
              id="profile-address"
              name="address"
              autoComplete="street-address"
              placeholder="House, road, area (optional)"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="About you" htmlFor="profile-bio" hint="Brief health context for your care team (optional)." className="sm:col-span-2">
            <Textarea
              id="profile-bio"
              name="bio"
              rows={4}
              maxLength={1200}
              placeholder="e.g. Living with hypertension since 2021; prefer online follow-ups on weekday evenings."
              value={form.bio}
              onChange={(e) => setField("bio", e.target.value)}
              disabled={saving}
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
          {dirty ? <span className="text-xs font-medium text-amber-600 dark:text-amber-300">You have unsaved changes</span> : null}
          <Button type="submit" loading={saving} disabled={!dirty}>
            {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*  Specialist profile tab (operators only)                                    */
/* -------------------------------------------------------------------------- */
interface SpecialistForm {
  department: string;
  designation: string;
  clinicName: string;
  clinicAddress: string;
  city: string;
  experienceYears: string;
  consultationFee: string;
  bmdcRegNo: string;
  licenseNumber: string;
  licenseDocumentUrl: string;
  certificateUrl: string;
  about: string;
  qualifications: string;
  languages: string;
  services: string;
}

function toSpecialistForm(profile: DoctorProfile | null): SpecialistForm {
  return {
    department: profile?.department || "",
    designation: profile?.designation || "",
    clinicName: profile?.clinicName || "",
    clinicAddress: profile?.clinicAddress || "",
    city: profile?.city || "",
    experienceYears: profile?.experienceYears !== undefined && profile?.experienceYears !== null ? String(profile.experienceYears) : "",
    consultationFee: profile?.consultationFee !== undefined && profile?.consultationFee !== null ? String(profile.consultationFee) : "1000",
    bmdcRegNo: profile?.bmdcRegNo || "",
    licenseNumber: profile?.licenseNumber || "",
    licenseDocumentUrl: profile?.licenseDocumentUrl || "",
    certificateUrl: profile?.certificateUrl || "",
    about: profile?.about || "",
    qualifications: (profile?.qualifications || []).join(", "),
    languages: (profile?.languages || []).join(", "),
    services: (profile?.services || []).join(", "),
  };
}

function SpecialistProfileTab() {
  const { doctorProfile, setDoctorProfile } = useAuth();
  const [form, setForm] = useState<SpecialistForm>(() => toSpecialistForm(doctorProfile));
  const [departments, setDepartments] = useState<string[]>(SPECIALTIES);
  const [errors, setErrors] = useState<Partial<Record<keyof SpecialistForm, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(toSpecialistForm(doctorProfile));
  }, [doctorProfile]);

  useEffect(() => {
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

  const status = doctorProfile?.verificationStatus || "pending";
  const departmentOptions = useMemo(
    () => [...new Set([...(form.department ? [form.department] : []), ...departments])],
    [form.department, departments]
  );

  const setField = (key: keyof SpecialistForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!form.department) next.department = "Please choose your department.";
    const fee = Number(form.consultationFee);
    if (form.consultationFee === "" || Number.isNaN(fee) || fee < 0) next.consultationFee = "Enter a valid fee (0 or more).";
    const exp = form.experienceYears === "" ? 0 : Number(form.experienceYears);
    if (Number.isNaN(exp) || exp < 0 || exp > 70) next.experienceYears = "Experience must be between 0 and 70 years.";
    for (const key of ["licenseDocumentUrl", "certificateUrl"] as const) {
      const value = form[key].trim();
      if (value && !/^https?:\/\/\S+$/i.test(value)) next[key] = "Enter a valid document URL starting with http:// or https://";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const res = await api<{ message: string; data: DoctorProfile }>("/doctors/me/profile", {
        method: "PUT",
        body: {
          department: form.department,
          designation: form.designation.trim(),
          clinicName: form.clinicName.trim(),
          clinicAddress: form.clinicAddress.trim(),
          city: form.city.trim(),
          experienceYears: exp,
          consultationFee: fee,
          bmdcRegNo: form.bmdcRegNo.trim(),
          licenseNumber: form.licenseNumber.trim(),
          licenseDocumentUrl: form.licenseDocumentUrl.trim(),
          certificateUrl: form.certificateUrl.trim(),
          about: form.about.trim(),
          qualifications: parseListInput(form.qualifications),
          languages: parseListInput(form.languages),
          services: parseListInput(form.services),
        },
      });
      setDoctorProfile(res.data);
      setForm(toSpecialistForm(res.data));
      toast.success(res.message || "Specialist profile updated successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your specialist profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Verification status */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <BadgeCheck className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Verification status
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Only admin-approved specialists appear in patient search results.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            {doctorProfile?.isVerified ? (
              <Badge tone="green">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified badge
              </Badge>
            ) : (
              <Badge tone="neutral">No badge yet</Badge>
            )}
          </div>
        </div>

        <div className="mt-4">
          {status === "approved" ? (
            <Alert tone="success" title="Your specialist profile is live">
              Patients can find you in search results, view your verified profile and book your available slots.
              {doctorProfile?.verifiedAt ? ` Approved on ${formatShortDate(doctorProfile.verifiedAt)}.` : ""}
            </Alert>
          ) : status === "rejected" ? (
            <Alert tone="danger" title="Your application needs changes">
              <p>
                <span className="font-semibold">Reviewer note:</span> {doctorProfile?.rejectionReason || "Please review your details and documents."}
              </p>
              <p className="mt-1.5">
                Update your profile or documents below and save. Your profile will automatically be re-submitted to the admin verification queue.
              </p>
            </Alert>
          ) : (
            <Alert tone="warning" title="Awaiting admin verification">
              Your profile is in the verification queue. Complete every section below and add your BMDC licence document so an admin can approve you quickly.
              Your profile stays hidden from patients until then.
            </Alert>
          )}
        </div>
      </Card>

      {/* Professional details */}
      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
          <Stethoscope className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Professional details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Shown on your public specialist profile and booking page.</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Department / Specialty" htmlFor="spec-department" error={errors.department} required>
            <Select
              id="spec-department"
              value={form.department}
              onChange={(e) => setField("department", e.target.value)}
              aria-invalid={Boolean(errors.department)}
              disabled={saving}
            >
              <option value="">Select department</option>
              {departmentOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Designation" htmlFor="spec-designation" hint="e.g. Consultant Cardiologist">
            <Input
              id="spec-designation"
              placeholder="Consultant Cardiologist"
              value={form.designation}
              onChange={(e) => setField("designation", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="BMDC registration no." htmlFor="spec-bmdc">
            <Input
              id="spec-bmdc"
              placeholder="e.g. A-58231"
              value={form.bmdcRegNo}
              onChange={(e) => setField("bmdcRegNo", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="Licence / registration number" htmlFor="spec-license">
            <Input
              id="spec-license"
              placeholder="Same as BMDC or clinic licence no."
              value={form.licenseNumber}
              onChange={(e) => setField("licenseNumber", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="Years of experience" htmlFor="spec-exp" error={errors.experienceYears}>
            <Input
              id="spec-exp"
              type="number"
              min={0}
              max={70}
              inputMode="numeric"
              placeholder="10"
              value={form.experienceYears}
              onChange={(e) => setField("experienceYears", e.target.value)}
              aria-invalid={Boolean(errors.experienceYears)}
              disabled={saving}
            />
          </Field>

          <Field label="Consultation fee (BDT)" htmlFor="spec-fee" error={errors.consultationFee} required>
            <div className="relative">
              <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="spec-fee"
                type="number"
                min={0}
                step={50}
                inputMode="numeric"
                className="pl-10"
                value={form.consultationFee}
                onChange={(e) => setField("consultationFee", e.target.value)}
                aria-invalid={Boolean(errors.consultationFee)}
                disabled={saving}
              />
            </div>
          </Field>

          <Field label="Clinic / chamber name" htmlFor="spec-clinic">
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="spec-clinic"
                placeholder="e.g. Square Hospital"
                className="pl-10"
                value={form.clinicName}
                onChange={(e) => setField("clinicName", e.target.value)}
                disabled={saving}
              />
            </div>
          </Field>

          <Field label="City" htmlFor="spec-city">
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Select
                id="spec-city"
                className="pl-10"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                disabled={saving}
              >
                <option value="">Select city</option>
                {[...new Set([...(form.city ? [form.city] : []), ...CITIES])].map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Clinic address" htmlFor="spec-address" className="sm:col-span-2">
            <Input
              id="spec-address"
              placeholder="House, road, area, city"
              value={form.clinicAddress}
              onChange={(e) => setField("clinicAddress", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="About you" htmlFor="spec-about" hint="Your approach, focus areas and notable experience." className="sm:col-span-2">
            <Textarea
              id="spec-about"
              rows={4}
              maxLength={3000}
              placeholder="Describe your clinical focus, treatment philosophy and what patients can expect during a consultation."
              value={form.about}
              onChange={(e) => setField("about", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="Qualifications" htmlFor="spec-qualifications" hint="Separate with commas, e.g. MBBS, FCPS (Cardiology), MD">
            <Input
              id="spec-qualifications"
              placeholder="MBBS, FCPS (Cardiology)"
              value={form.qualifications}
              onChange={(e) => setField("qualifications", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="Languages" htmlFor="spec-languages" hint="Separate with commas, e.g. Bangla, English">
            <Input
              id="spec-languages"
              placeholder="Bangla, English"
              value={form.languages}
              onChange={(e) => setField("languages", e.target.value)}
              disabled={saving}
            />
          </Field>

          <Field label="Services offered" htmlFor="spec-services" hint="Separate with commas." className="sm:col-span-2">
            <Input
              id="spec-services"
              placeholder="Echocardiogram review, Hypertension management, ECG interpretation"
              value={form.services}
              onChange={(e) => setField("services", e.target.value)}
              disabled={saving}
            />
          </Field>
        </div>
      </Card>

      {/* Verification documents */}
      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
          <FileText className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Verification documents
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste secure links to scans of your BMDC licence and board certificate. Only CareSync admins can review them for verification.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <ImageUrlField
              id="spec-license-doc"
              label="BMDC licence document URL"
              value={form.licenseDocumentUrl}
              onChange={(url) => setField("licenseDocumentUrl", url)}
              disabled={saving}
              hint={IMGBB_API_KEY ? "Upload a clear scan or photo (JPG/PNG/PDF preview image, up to 5 MB) or paste a link." : undefined}
            />
            {errors.licenseDocumentUrl ? <p className="mt-1 text-xs font-medium text-danger">{errors.licenseDocumentUrl}</p> : null}
          </div>
          <div>
            <ImageUrlField
              id="spec-certificate"
              label="Board certificate / additional document URL"
              value={form.certificateUrl}
              onChange={(url) => setField("certificateUrl", url)}
              disabled={saving}
            />
            {errors.certificateUrl ? <p className="mt-1 text-xs font-medium text-danger">{errors.certificateUrl}</p> : null}
          </div>

          {form.licenseDocumentUrl || form.certificateUrl ? (
            <div className="flex flex-wrap gap-2">
              {form.licenseDocumentUrl ? (
                <a
                  href={form.licenseDocumentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Preview licence document
                </a>
              ) : null}
              {form.certificateUrl ? (
                <a
                  href={form.certificateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Preview certificate
                </a>
              ) : null}
            </div>
          ) : (
            <p className="flex items-start gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              No documents attached yet. Applications without documents take longer to verify.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
          {status === "rejected" ? (
            <span className="text-xs font-medium text-muted-foreground">Saving re-submits your profile for admin review.</span>
          ) : null}
          <Button type="submit" loading={saving}>
            {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
            {saving ? "Saving…" : status === "rejected" ? "Save & re-submit" : "Save specialist profile"}
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*  Security tab                                                               */
/* -------------------------------------------------------------------------- */
const NEW_PASSWORD_RULES = [
  { key: "length", label: "At least 6 characters", test: (v: string) => v.length >= 6 },
  { key: "upper", label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { key: "lower", label: "One lowercase letter", test: (v: string) => /[a-z]/.test(v) },
];

function SecurityTab() {
  const { logout } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const checks = NEW_PASSWORD_RULES.map((rule) => ({ ...rule, ok: rule.test(form.newPassword) }));
  const newPasswordValid = checks.every((c) => c.ok);

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!form.currentPassword) next.currentPassword = "Enter your current password.";
    if (!newPasswordValid) next.newPassword = "New password must be at least 6 characters and include uppercase and lowercase letters.";
    else if (form.newPassword === form.currentPassword) next.newPassword = "Choose a password different from your current one.";
    if (form.confirmPassword !== form.newPassword) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await api<{ message: string }>("/auth/me/password", {
        method: "PUT",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      toast.success(res.message || "Password changed successfully");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <Lock className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Change password
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Use a strong password you don&apos;t reuse on other sites.</p>
          </div>
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-pressed={show}
          >
            {show ? "Hide passwords" : "Show passwords"}
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <Field label="Current password" htmlFor="sec-current" error={errors.currentPassword} required>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="sec-current"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your current password"
                className="pl-10"
                value={form.currentPassword}
                onChange={(e) => setField("currentPassword", e.target.value)}
                aria-invalid={Boolean(errors.currentPassword)}
                disabled={saving}
              />
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="sec-new" error={errors.newPassword} required>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="sec-new"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="New password"
                  className="pl-10"
                  value={form.newPassword}
                  onChange={(e) => setField("newPassword", e.target.value)}
                  aria-invalid={Boolean(errors.newPassword)}
                  disabled={saving}
                />
              </div>
            </Field>
            <Field label="Confirm new password" htmlFor="sec-confirm" error={errors.confirmPassword} required>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="sec-confirm"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                  className="pl-10"
                  value={form.confirmPassword}
                  onChange={(e) => setField("confirmPassword", e.target.value)}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  disabled={saving}
                />
              </div>
            </Field>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {checks.map((rule) => (
              <li
                key={rule.key}
                className={cn("flex items-center gap-1.5 text-xs font-medium", rule.ok ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}
              >
                {rule.ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />}
                {rule.label}
              </li>
            ))}
          </ul>

          <div className="flex justify-end border-t border-border pt-5">
            <Button type="submit" loading={saving}>
              {!saving ? <ShieldCheck className="h-4 w-4" aria-hidden="true" /> : null}
              {saving ? "Updating password…" : "Update password"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-base font-extrabold text-foreground">Sign out of CareSync</h2>
          <p className="mt-1 text-sm text-muted-foreground">End this session on this device. Use this on shared or public computers.</p>
        </div>
        <Button variant="danger" onClick={() => logout()} className="shrink-0">
          Sign out
        </Button>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page shell                                                                 */
/* -------------------------------------------------------------------------- */
type TabKey = "personal" | "specialist" | "security";

function ProfileContent() {
  const { user, loading, doctorProfile } = useAuth();
  const [tab, setTab] = useState<TabKey>("personal");

  if (loading || !user) return <PageLoader label="Loading your profile…" />;

  const tabs: { key: TabKey; label: string; icon: typeof UserRound; show: boolean }[] = [
    { key: "personal", label: "Personal info", icon: UserRound, show: true },
    { key: "specialist", label: "Specialist profile", icon: Stethoscope, show: user.role === "operator" },
    { key: "security", label: "Security", icon: ShieldCheck, show: true },
  ];

  return (
    <div className="flex-1 bg-linear-to-b from-muted/30 via-background to-background">
      {/* Cover header */}
      <section className="relative overflow-hidden border-b border-border bg-linear-to-br from-teal-700 via-teal-800 to-emerald-950 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-50" aria-hidden="true">
          <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-teal-400/30 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
        </div>
        <div className="container-page relative py-8 sm:py-10">
          <Link
            href={dashboardPath(user.role)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-100/90 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to dashboard
          </Link>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Avatar src={user.image} name={user.name} size="xl" className="h-24 w-24 rounded-3xl text-3xl ring-4 ring-white/20" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="teal" className="border-white/20 bg-white/15 text-white">
                    {user.role === "operator" ? <Stethoscope className="h-3 w-3" aria-hidden="true" /> : user.role === "admin" ? <ShieldCheck className="h-3 w-3" aria-hidden="true" /> : <UserRound className="h-3 w-3" aria-hidden="true" />}
                    {titleForRole(user.role)}
                  </Badge>
                  {user.role === "operator" && doctorProfile ? <StatusBadge status={doctorProfile.verificationStatus} /> : null}
                  {user.isSuspended ? <Badge tone="rose">Suspended</Badge> : null}
                </div>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{user.name}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-teal-50/80">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {user.email}
                  </span>
                  {user.city ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {user.city}
                    </span>
                  ) : null}
                  {user.createdAt ? <span>Member since {formatShortDate(user.createdAt)}</span> : null}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-8">
        {/* Tabs */}
        <div role="tablist" aria-label="Profile sections" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
          {tabs
            .filter((t) => t.show)
            .map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" /> {label}
                  {key === "specialist" && doctorProfile?.verificationStatus === "pending" ? (
                    <span className={cn("ml-0.5 h-2 w-2 rounded-full", active ? "bg-primary-foreground" : "bg-amber-500")} aria-label="Pending verification" />
                  ) : null}
                </button>
              );
            })}
        </div>

        <div className="mx-auto max-w-4xl">
          {tab === "personal" ? <PersonalInfoTab /> : null}
          {tab === "specialist" && user.role === "operator" ? <SpecialistProfileTab /> : null}
          {tab === "security" ? <SecurityTab /> : null}
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <ProfileContent />
    </RequireAuth>
  );
}
