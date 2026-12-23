"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  History,
  Hourglass,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Save,
  Search,
  Star,
  Stethoscope,
  Trash2,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import { RevenueAreaChart, StatusDonutChart, VolumeBarChart, WeeklyBarsChart } from "@/components/dashboard/charts";
import { ChartCard, DashboardHero, StatCard, TabBar } from "@/components/dashboard/shared";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  StatusBadge,
  Stars,
  Textarea,
  buttonClass,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, toQuery } from "@/lib/api";
import type { Appointment, DoctorProfile, Medicine, OperatorAnalytics, Slot } from "@/lib/types";
import {
  cn,
  firstName,
  formatBDT,
  formatDateKey,
  formatShortDate,
  formatTime,
  formatTimestamp,
  labelize,
  localDateKey,
  relativeDateLabel,
} from "@/lib/utils";

type TabKey = "overview" | "schedule" | "queue";
type QueueScope = "upcoming" | "all";

interface OperatorAppointmentsResponse {
  data: Appointment[];
  summary: { total: number; today: number; pending: number; inProgress: number; completed: number };
}

interface SlotFormState {
  date: string;
  startTime: string;
  endTime: string;
  fee: string;
  mode: "in-person" | "online";
}

interface MedicineRow {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

interface RxFormState {
  diagnosis: string;
  advice: string;
  followUpDate: string;
  medicines: MedicineRow[];
}

const EMPTY_MEDICINE: MedicineRow = { name: "", dosage: "", frequency: "", duration: "" };

const NEXT_ACTIONS: Record<string, { status: "confirmed" | "in-progress" | "completed"; label: string; icon: typeof CheckCircle2; variant: "primary" | "success" | "soft" }[]> = {
  pending: [
    { status: "confirmed", label: "Confirm booking", icon: CheckCircle2, variant: "primary" },
    { status: "in-progress", label: "Start consultation", icon: Video, variant: "soft" },
  ],
  confirmed: [
    { status: "in-progress", label: "Start consultation", icon: Video, variant: "primary" },
    { status: "completed", label: "Complete", icon: CheckCircle2, variant: "success" },
  ],
  "in-progress": [{ status: "completed", label: "Complete consultation", icon: CheckCircle2, variant: "success" }],
};

const STATUS_FILTERS = ["all", "pending", "confirmed", "in-progress", "completed", "cancelled"] as const;

/* ========================================================================== */
/*  Operator dashboard                                                        */
/* ========================================================================== */
function OperatorDashboardContent() {
  const { user, setDoctorProfile, refreshUser } = useAuth();

  const [tab, setTab] = useState<TabKey>("overview");

  /* Profile */
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  /* Analytics */
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  /* Slots */
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [slotForm, setSlotForm] = useState<SlotFormState>({
    date: localDateKey(),
    startTime: "10:00",
    endTime: "10:30",
    fee: "1000",
    mode: "in-person",
  });
  const [slotFormError, setSlotFormError] = useState<string | null>(null);
  const [slotSaving, setSlotSaving] = useState(false);
  const [editSlot, setEditSlot] = useState<Slot | null>(null);
  const [editForm, setEditForm] = useState<SlotFormState>({ date: "", startTime: "", endTime: "", fee: "", mode: "in-person" });
  const [editSaving, setEditSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Slot | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* Queue */
  const [queueScope, setQueueScope] = useState<QueueScope>("upcoming");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queueSummary, setQueueSummary] = useState<OperatorAppointmentsResponse["summary"] | null>(null);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState<{ id: string; status: string } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  /* Chart / consultation modal */
  const [chartOpen, setChartOpen] = useState(false);
  const [chartId, setChartId] = useState<string | null>(null);
  const [chart, setChart] = useState<Appointment | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [rxForm, setRxForm] = useState<RxFormState>({ diagnosis: "", advice: "", followUpDate: "", medicines: [{ ...EMPTY_MEDICINE }] });
  const [rxSaving, setRxSaving] = useState(false);
  const [notesForm, setNotesForm] = useState({ consultationNotes: "", notesFileUrl: "" });
  const [notesSaving, setNotesSaving] = useState(false);
  const chartRequestId = useRef(0);

  /* ------------------------------- Loaders ------------------------------- */
  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const res = await api<{ data: DoctorProfile }>("/doctors/me/profile");
      setProfile(res.data);
      setDoctorProfile(res.data);
    } catch {
      // The header still works with the auth-context profile
    } finally {
      setProfileLoading(false);
    }
  }, [setDoctorProfile]);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const res = await api<{ data: OperatorAnalytics }>("/analytics/operator");
      setAnalytics(res.data);
    } catch (error) {
      setAnalyticsError(error instanceof Error ? error.message : "Could not load your practice analytics.");
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const loadSlots = useCallback(async () => {
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const res = await api<{ data: Slot[] }>(`/slots/mine${toQuery({ from: localDateKey() })}`);
      setSlots(res.data || []);
    } catch (error) {
      setSlotsError(error instanceof Error ? error.message : "Could not load your schedule.");
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setQueueLoading(true);
    setQueueError(null);
    try {
      const query = toQuery({
        scope: queueScope === "upcoming" ? "upcoming" : undefined,
        status: queueScope === "all" && statusFilter !== "all" ? statusFilter : undefined,
        date: queueScope === "all" && dateFilter ? dateFilter : undefined,
        search: search || undefined,
      });
      const res = await api<OperatorAppointmentsResponse>(`/appointments/operator${query}`);
      setAppointments(res.data || []);
      setQueueSummary(res.summary);
    } catch (error) {
      setQueueError(error instanceof Error ? error.message : "Could not load your patient queue.");
    } finally {
      setQueueLoading(false);
    }
  }, [queueScope, statusFilter, dateFilter, search]);

  useEffect(() => {
    void loadProfile();
    void loadAnalytics();
    void loadSlots();
    void refreshUser();
  }, [loadProfile, loadAnalytics, loadSlots, refreshUser]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  // Default new-slot fee to the specialist's consultation fee once the profile arrives
  useEffect(() => {
    if (profile && !slotSaving) {
      setSlotForm((prev) => (prev.fee === "1000" ? { ...prev, fee: String(profile.consultationFee ?? 1000) } : prev));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAppointments(), loadAnalytics(), loadSlots()]);
  }, [loadAppointments, loadAnalytics, loadSlots]);

  /* ------------------------------- Slot CRUD ------------------------------- */
  const validateSlotForm = (form: SlotFormState): string | null => {
    if (!form.date) return "Please choose a date.";
    if (form.date < localDateKey()) return "Slots cannot be created or moved to a past date.";
    if (!form.startTime || !form.endTime) return "Please set both start and end times.";
    if (form.endTime <= form.startTime) return "End time must be later than start time.";
    const fee = Number(form.fee);
    if (form.fee === "" || Number.isNaN(fee) || fee < 0) return "Enter a valid consultation fee (0 or more).";
    return null;
  };

  const handleCreateSlot = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validateSlotForm(slotForm);
    if (problem) {
      setSlotFormError(problem);
      toast.error(problem);
      return;
    }
    setSlotFormError(null);
    setSlotSaving(true);
    try {
      const res = await api<{ message: string; data: Slot }>("/slots", {
        method: "POST",
        body: {
          date: slotForm.date,
          startTime: slotForm.startTime,
          endTime: slotForm.endTime,
          fee: Number(slotForm.fee),
          mode: slotForm.mode,
        },
      });
      toast.success(res.message || "Slot created successfully");
      setSlotForm((prev) => ({ ...prev, startTime: "", endTime: "" }));
      await loadSlots();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not create the slot. Please try again.";
      setSlotFormError(message);
      toast.error(message);
    } finally {
      setSlotSaving(false);
    }
  };

  const openEditSlot = (slot: Slot) => {
    setEditSlot(slot);
    setEditForm({ date: slot.dateKey, startTime: slot.startTime, endTime: slot.endTime, fee: String(slot.fee), mode: slot.mode });
  };

  const handleUpdateSlot = async () => {
    if (!editSlot || editSaving) return;
    const problem = validateSlotForm(editForm);
    if (problem) {
      toast.error(problem);
      return;
    }
    setEditSaving(true);
    try {
      const res = await api<{ message: string }>(`/slots/${editSlot._id}`, {
        method: "PUT",
        body: {
          date: editForm.date,
          startTime: editForm.startTime,
          endTime: editForm.endTime,
          fee: Number(editForm.fee),
          mode: editForm.mode,
        },
      });
      toast.success(res.message || "Slot updated successfully");
      setEditSlot(null);
      await loadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the slot.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteSlot = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await api<{ message: string }>(`/slots/${deleteTarget._id}`, { method: "DELETE" });
      toast.success(res.message || "Slot removed successfully");
      setDeleteTarget(null);
      await loadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the slot.");
    } finally {
      setDeleting(false);
    }
  };

  /* --------------------------- Appointment lifecycle --------------------------- */
  const changeStatus = async (appointment: Appointment, status: "confirmed" | "in-progress" | "completed") => {
    if (transitioning) return;
    setTransitioning({ id: appointment._id, status });
    try {
      const res = await api<{ message: string }>(`/appointments/${appointment._id}/status`, {
        method: "PATCH",
        body: { status },
      });
      toast.success(res.message || `Appointment marked as ${labelize(status)}`);
      await refreshAll();
      if (chartOpen && chartId === appointment._id) await openChart(appointment._id, true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the appointment status.");
    } finally {
      setTransitioning(null);
    }
  };

  const submitCancelAppointment = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      const res = await api<{ message: string }>(`/appointments/${cancelTarget._id}/status`, {
        method: "PATCH",
        body: { status: "cancelled", reason: cancelReason.trim() || undefined },
      });
      toast.success(res.message || "Appointment cancelled");
      setCancelTarget(null);
      setCancelReason("");
      await refreshAll();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel this appointment.");
    } finally {
      setCancelling(false);
    }
  };

  /* ----------------------------- Chart modal ----------------------------- */
  const hydrateChart = (data: Appointment) => {
    setChart(data);
    setNotesForm({ consultationNotes: data.consultationNotes || "", notesFileUrl: data.notesFileUrl || "" });
    setRxForm({
      diagnosis: data.prescription?.diagnosis || "",
      advice: data.prescription?.advice || "",
      followUpDate: data.prescription?.followUpDate || "",
      medicines:
        data.prescription?.medicines?.length
          ? data.prescription.medicines.map((m) => ({ name: m.name || "", dosage: m.dosage || "", frequency: m.frequency || "", duration: m.duration || "" }))
          : [{ ...EMPTY_MEDICINE }],
    });
  };

  const openChart = async (appointmentId: string, silent = false) => {
    const requestId = Date.now();
    chartRequestId.current = requestId;
    if (!silent) {
      setChartOpen(true);
      setChart(null);
      setChartId(appointmentId);
    }
    setChartLoading(true);
    try {
      const res = await api<{ data: Appointment }>(`/appointments/${appointmentId}`);
      if (chartRequestId.current !== requestId) return;
      hydrateChart(res.data);
    } catch (error) {
      if (!silent) {
        toast.error(error instanceof Error ? error.message : "Could not open the patient chart.");
        setChartOpen(false);
      }
    } finally {
      if (chartRequestId.current === requestId) setChartLoading(false);
    }
  };

  const handleSavePrescription = async () => {
    if (!chart || rxSaving) return;
    const medicines: Medicine[] = rxForm.medicines
      .map((m) => ({ name: m.name.trim(), dosage: m.dosage.trim(), frequency: m.frequency.trim(), duration: m.duration.trim() }))
      .filter((m) => m.name);
    if (!rxForm.diagnosis.trim() && medicines.length === 0) {
      toast.error("Add a diagnosis or at least one medicine to issue a prescription.");
      return;
    }
    setRxSaving(true);
    try {
      const res = await api<{ message: string; data: Appointment }>(`/appointments/${chart._id}/prescription`, {
        method: "PATCH",
        body: {
          diagnosis: rxForm.diagnosis.trim(),
          advice: rxForm.advice.trim(),
          followUpDate: rxForm.followUpDate,
          medicines,
        },
      });
      toast.success(res.message || "Digital prescription issued successfully");
      hydrateChart({ ...chart, ...res.data, payment: chart.payment || null, patientHistory: chart.patientHistory });
      await loadAppointments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the prescription.");
    } finally {
      setRxSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!chart || notesSaving) return;
    const url = notesForm.notesFileUrl.trim();
    if (url && !/^https?:\/\/\S+$/i.test(url)) {
      toast.error("Notes file URL must start with http:// or https://");
      return;
    }
    setNotesSaving(true);
    try {
      const res = await api<{ message: string; data: Appointment }>(`/appointments/${chart._id}/notes`, {
        method: "PATCH",
        body: { consultationNotes: notesForm.consultationNotes.trim(), notesFileUrl: url },
      });
      toast.success(res.message || "Consultation notes saved");
      hydrateChart({ ...chart, ...res.data, payment: chart.payment || null, patientHistory: chart.patientHistory });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save consultation notes.");
    } finally {
      setNotesSaving(false);
    }
  };

  const updateMedicine = (index: number, key: keyof MedicineRow, value: string) => {
    setRxForm((prev) => ({
      ...prev,
      medicines: prev.medicines.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    }));
  };

  /* ------------------------------ Derived data ------------------------------ */
  const effectiveProfile = profile || null;
  const verificationStatus = effectiveProfile?.verificationStatus || "pending";

  const groupedSlots = useMemo(() => {
    const groups = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = slot.dateKey;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(slot);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  const tabs = [
    { key: "overview" as TabKey, label: "Overview", icon: Activity },
    { key: "schedule" as TabKey, label: "Schedule & Slots", icon: CalendarClock, count: slots.length },
    { key: "queue" as TabKey, label: "Patient Queue", icon: Users, count: queueSummary?.pending },
  ];

  const summary = analytics?.summary;

  /* --------------------------------- Render --------------------------------- */
  return (
    <div className="space-y-7">
      <DashboardHero
        eyebrow="Specialist workspace"
        title={`Welcome, ${user?.name || effectiveProfile?.name || "Doctor"}`}
        subtitle="Manage your availability, run your patient queue, issue digital prescriptions and track your practice performance with live analytics."
        right={
          <div className="flex flex-wrap gap-2">
            <Badge tone={verificationStatus === "approved" ? "green" : verificationStatus === "rejected" ? "rose" : "amber"} className="h-9 px-3.5 text-xs">
              {verificationStatus === "approved" ? <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
              {verificationStatus === "approved" ? (effectiveProfile?.isVerified ? "Verified specialist" : "Approved specialist") : verificationStatus === "rejected" ? "Verification rejected" : "Awaiting verification"}
            </Badge>
            <Link href="/profile" className={buttonClass("outline", "md")}>
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit specialist profile
            </Link>
          </div>
        }
      />

      {/* Verification notices */}
      {!profileLoading && verificationStatus === "pending" ? (
        <Alert tone="warning" title="Your profile is awaiting admin verification">
          Patients can&apos;t discover or book you until an admin approves your BMDC documents. Complete every section of your specialist profile, add your
          licence document and you&apos;ll be reviewed shortly.{" "}
          <Link href="/profile" className="font-bold underline underline-offset-2">
            Complete profile
          </Link>
        </Alert>
      ) : null}
      {!profileLoading && verificationStatus === "rejected" ? (
        <Alert tone="danger" title="Your specialist application needs changes">
          <span className="font-semibold">Reviewer note:</span> {effectiveProfile?.rejectionReason || "Please review your details and documents."} Update your
          profile in{" "}
          <Link href="/profile" className="font-bold underline underline-offset-2">
            Profile settings
          </Link>{" "}
          and save to re-submit for verification.
        </Alert>
      ) : null}

      <TabBar tabs={tabs} active={tab} onChange={setTab} label="Specialist dashboard sections" />

      {/* ================================ OVERVIEW ================================ */}
      {tab === "overview" ? (
        analyticsLoading && !analytics ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 rounded-2xl" />
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Skeleton className="h-80 rounded-2xl" />
              <Skeleton className="h-80 rounded-2xl" />
            </div>
          </div>
        ) : analyticsError ? (
          <Alert tone="danger" title="Couldn't load your analytics">
            {analyticsError}{" "}
            <button type="button" onClick={() => void loadAnalytics()} className="cursor-pointer font-bold underline underline-offset-2">
              Try again
            </button>
          </Alert>
        ) : analytics && summary ? (
          <div className="space-y-5">
            {/* Stat cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total appointments" value={summary.totalAppointments} hint={`${summary.activeAppointments} currently active`} icon={CalendarDays} tone="teal" />
              <StatCard label="Completed consultations" value={summary.completedAppointments} hint={`${summary.cancelledAppointments} cancelled`} icon={CheckCircle2} tone="emerald" />
              <StatCard label="Total revenue" value={formatBDT(summary.totalRevenue)} hint={`${summary.paidAppointments} paid consultations`} icon={Wallet} tone="sky" />
              <StatCard
                label="Average rating"
                value={summary.avgRating ? summary.avgRating.toFixed(1) : "New"}
                hint={`${summary.ratingCount} verified patient review${summary.ratingCount === 1 ? "" : "s"}`}
                icon={Star}
                tone="amber"
              />
            </div>

            {/* Charts */}
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Monthly revenue" subtitle="Paid consultation earnings from MongoDB aggregation">
                <RevenueAreaChart data={analytics.monthly.map((m) => ({ label: m.label, revenue: m.revenue }))} />
              </ChartCard>
              <ChartCard title="Monthly appointment volume" subtitle="Total bookings vs. completed consultations">
                <VolumeBarChart data={analytics.monthly.map((m) => ({ label: m.label, total: m.appointments, completed: m.completed }))} />
              </ChartCard>
              <ChartCard title="Daily volume — recent days" subtitle="Bookings per day across your latest activity window">
                <WeeklyBarsChart data={analytics.weekly} />
              </ChartCard>
              <ChartCard title="Appointment status breakdown" subtitle="Where your bookings stand right now">
                <StatusDonutChart data={analytics.statusBreakdown.map((s) => ({ name: labelize(s.status), value: s.count }))} />
              </ChartCard>
            </div>

            {/* Recent reviews */}
            <ChartCard
              title="Recent patient reviews"
              subtitle={`${summary.ratingCount} verified rating${summary.ratingCount === 1 ? "" : "s"} · average ${summary.avgRating ? summary.avgRating.toFixed(1) : "—"}/5`}
            >
              {analytics.recentReviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
                  <p className="text-sm font-bold text-foreground">No reviews yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">Completed consultations can be rated by patients. Their feedback will appear here.</p>
                </div>
              ) : (
                <ul className="grid gap-3.5 md:grid-cols-2">
                  {analytics.recentReviews.map((review, idx) => (
                    <li key={`${review.patientName}-${idx}`} className="rounded-2xl border border-border bg-muted/20 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={review.patientName} size="sm" className="ring-0" />
                          <div>
                            <p className="text-sm font-bold text-foreground">{review.patientName}</p>
                            <p className="text-[11px] text-muted-foreground">{review.department || "Consultation"}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Stars value={review.rating} size={13} />
                          <p className="mt-0.5 text-[10px] text-muted-foreground">{formatShortDate(review.reviewedAt)}</p>
                        </div>
                      </div>
                      {review.reviewComment ? <p className="mt-2.5 text-[13px] italic leading-relaxed text-muted-foreground">“{review.reviewComment}”</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>
          </div>
        ) : null
      ) : null}

      {/* ================================ SCHEDULE ================================ */}
      {tab === "schedule" ? (
        <div className="space-y-6">
          <div className="grid items-start gap-5 lg:grid-cols-[380px_1fr]">
            {/* Create slot */}
            <Card className="p-5 sm:p-6 lg:sticky lg:top-24">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Plus className="h-4.5 w-4.5 text-primary" aria-hidden="true" /> Add a consultation slot
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Your doctor identity, department and clinic are attached automatically from your verified profile — never from the browser.
              </p>

              <form onSubmit={handleCreateSlot} noValidate className="mt-5 space-y-4">
                <Field label="Date" htmlFor="slot-date" required>
                  <Input
                    id="slot-date"
                    type="date"
                    min={localDateKey()}
                    value={slotForm.date}
                    onChange={(e) => {
                      setSlotForm((p) => ({ ...p, date: e.target.value }));
                      setSlotFormError(null);
                    }}
                    disabled={slotSaving}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start time" htmlFor="slot-start" required>
                    <Input
                      id="slot-start"
                      type="time"
                      value={slotForm.startTime}
                      onChange={(e) => {
                        setSlotForm((p) => ({ ...p, startTime: e.target.value }));
                        setSlotFormError(null);
                      }}
                      disabled={slotSaving}
                    />
                  </Field>
                  <Field label="End time" htmlFor="slot-end" required>
                    <Input
                      id="slot-end"
                      type="time"
                      value={slotForm.endTime}
                      onChange={(e) => {
                        setSlotForm((p) => ({ ...p, endTime: e.target.value }));
                        setSlotFormError(null);
                      }}
                      disabled={slotSaving}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Fee (BDT)" htmlFor="slot-fee" required>
                    <Input
                      id="slot-fee"
                      type="number"
                      min={0}
                      step={50}
                      inputMode="numeric"
                      value={slotForm.fee}
                      onChange={(e) => {
                        setSlotForm((p) => ({ ...p, fee: e.target.value }));
                        setSlotFormError(null);
                      }}
                      disabled={slotSaving}
                    />
                  </Field>
                  <Field label="Mode" htmlFor="slot-mode" required>
                    <Select
                      id="slot-mode"
                      value={slotForm.mode}
                      onChange={(e) => setSlotForm((p) => ({ ...p, mode: e.target.value as SlotFormState["mode"] }))}
                      disabled={slotSaving}
                    >
                      <option value="in-person">In-person</option>
                      <option value="online">Online video</option>
                    </Select>
                  </Field>
                </div>

                {slotFormError ? (
                  <Alert tone="danger" icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />}>
                    {slotFormError}
                  </Alert>
                ) : null}

                <Button type="submit" loading={slotSaving} className="w-full">
                  {!slotSaving ? <Plus className="h-4 w-4" aria-hidden="true" /> : null}
                  {slotSaving ? "Creating slot…" : "Publish slot"}
                </Button>
                <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                  Overlapping or same-time slots are rejected with a collision warning, and each slot can be booked by only one patient.
                </p>
              </form>
            </Card>

            {/* Slots list */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-foreground">Your upcoming slots</h2>
                  <p className="text-xs text-muted-foreground">
                    {slots.length} slot{slots.length === 1 ? "" : "s"} from today onward · booked slots can&apos;t be edited or removed
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => void loadSlots()} loading={slotsLoading}>
                  {!slotsLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : null} Refresh
                </Button>
              </div>

              {slotsLoading ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <Card key={i} className="p-5">
                      <Skeleton className="h-4 w-1/3" />
                      <div className="mt-4 space-y-2">
                        <Skeleton className="h-12 w-full rounded-xl" />
                        <Skeleton className="h-12 w-full rounded-xl" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : slotsError ? (
                <Alert tone="danger" title="Couldn't load your schedule">
                  {slotsError}{" "}
                  <button type="button" onClick={() => void loadSlots()} className="cursor-pointer font-bold underline underline-offset-2">
                    Try again
                  </button>
                </Alert>
              ) : groupedSlots.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock className="h-6 w-6" aria-hidden="true" />}
                  title="No upcoming slots yet"
                  description="Publish your first consultation slot using the form. Patients will be able to see and book it immediately once your profile is approved."
                />
              ) : (
                <div className="space-y-4">
                  {groupedSlots.map(([dateKey, daySlots]) => (
                    <Card key={dateKey} className="overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary dark:text-accent">
                            <CalendarDays className="h-4.5 w-4.5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-foreground">{relativeDateLabel(dateKey)}</p>
                            <p className="text-[11px] font-medium text-muted-foreground">{formatDateKey(dateKey)}</p>
                          </div>
                        </div>
                        <Badge tone="neutral">
                          {daySlots.length} slot{daySlots.length === 1 ? "" : "s"} ·{" "}
                          {daySlots.filter((s) => s.status === "available").length} open
                        </Badge>
                      </div>
                      <ul className="divide-y divide-border">
                        {daySlots.map((slot) => {
                          const booked = slot.status === "booked";
                          return (
                            <li key={slot._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-start gap-3.5">
                                <span
                                  className={cn(
                                    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                                    slot.mode === "online" ? "bg-sky-500/12 text-sky-600 dark:text-sky-300" : "bg-teal-500/12 text-teal-600 dark:text-teal-300"
                                  )}
                                >
                                  {slot.mode === "online" ? <Video className="h-4.5 w-4.5" aria-hidden="true" /> : <Building2 className="h-4.5 w-4.5" aria-hidden="true" />}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-extrabold text-foreground">
                                      {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                                    </p>
                                    <StatusBadge status={slot.status} />
                                    <Badge tone={slot.mode === "online" ? "sky" : "teal"}>{slot.mode === "online" ? "Online" : "In-person"}</Badge>
                                    <span className="text-sm font-bold text-foreground">{formatBDT(slot.fee)}</span>
                                  </div>
                                  {slot.appointment ? (
                                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                                      Booked by <span className="font-bold text-foreground">{slot.appointment.patientName}</span> · Ref {slot.appointment.bookingRef} ·{" "}
                                      {labelize(slot.appointment.status)} · {labelize(slot.appointment.paymentStatus)}
                                    </p>
                                  ) : (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {slot.mode === "online" ? "Online video consultation" : slot.clinicName || "In-person clinic visit"}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                                {booked ? (
                                  <span className="text-[11px] font-semibold text-muted-foreground">Locked — appointment attached</span>
                                ) : (
                                  <>
                                    <Button size="sm" variant="outline" onClick={() => openEditSlot(slot)}>
                                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                                    </Button>
                                    <Button size="sm" variant="danger" onClick={() => setDeleteTarget(slot)}>
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                                    </Button>
                                  </>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ================================= QUEUE ================================= */}
      {tab === "queue" ? (
        <div className="space-y-4">
          {queueSummary ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {[
                { label: "Total patients", value: queueSummary.total, icon: Users, tone: "teal" as const },
                { label: "Today", value: queueSummary.today, icon: CalendarDays, tone: "sky" as const },
                { label: "Pending / confirmed", value: queueSummary.pending, icon: Hourglass, tone: "amber" as const },
                { label: "In progress", value: queueSummary.inProgress, icon: Activity, tone: "violet" as const },
                { label: "Completed", value: queueSummary.completed, icon: CheckCircle2, tone: "emerald" as const },
              ].map((item) => (
                <StatCard key={item.label} label={item.label} value={item.value} icon={item.icon} tone={item.tone} />
              ))}
            </div>
          ) : null}

          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="inline-flex rounded-full border border-border bg-muted/40 p-1" role="group" aria-label="Queue scope">
                {(["upcoming", "all"] as QueueScope[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setQueueScope(value)}
                    aria-pressed={queueScope === value}
                    className={cn(
                      "cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-all",
                      queueScope === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {value === "upcoming" ? "Active & upcoming" : "All appointments"}
                  </button>
                ))}
              </div>

              <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:justify-end">
                <div className="relative sm:max-w-xs sm:flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    type="search"
                    placeholder="Search patient, email, ref…"
                    className="pl-10"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    aria-label="Search patient queue"
                  />
                </div>
                {queueScope === "all" ? (
                  <Input
                    type="date"
                    className="sm:w-44"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    aria-label="Filter by appointment date"
                  />
                ) : null}
              </div>
            </div>

            {queueScope === "all" ? (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {STATUS_FILTERS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    aria-pressed={statusFilter === value}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all active:scale-[0.97]",
                      statusFilter === value
                        ? "border-primary/40 bg-primary-soft text-primary dark:text-accent"
                        : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    )}
                  >
                    {value === "all" ? "All statuses" : labelize(value)}
                  </button>
                ))}
                {(statusFilter !== "all" || dateFilter) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all");
                      setDateFilter("");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
                  </button>
                ) : null}
              </div>
            ) : null}
          </Card>

          {queueLoading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="p-5">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-9 w-28 rounded-xl" />
                  </div>
                </Card>
              ))}
            </div>
          ) : queueError ? (
            <Alert tone="danger" title="Couldn't load your patient queue">
              {queueError}{" "}
              <button type="button" onClick={() => void loadAppointments()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : appointments.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" aria-hidden="true" />}
              title={queueScope === "upcoming" ? "No active or upcoming patients" : "No appointments match these filters"}
              description={
                queueScope === "upcoming"
                  ? "Once a patient books one of your slots, they'll appear here with their symptoms and payment status so you can prepare."
                  : "Try clearing the search or status filter to see more of your appointment history."
              }
              action={
                queueScope === "upcoming" ? (
                  <Button variant="outline" onClick={() => setTab("schedule")}>
                    <CalendarClock className="h-4 w-4" aria-hidden="true" /> Manage my slots
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStatusFilter("all");
                      setDateFilter("");
                      setSearchInput("");
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-4">
              {appointments.map((appt) => {
                const actions = NEXT_ACTIONS[appt.status] || [];
                const canCancel = ["pending", "confirmed", "in-progress"].includes(appt.status);
                const busy = transitioning?.id === appt._id;
                return (
                  <Card key={appt._id} className="overflow-hidden">
                    <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex items-start gap-4">
                        <Avatar src={appt.patient?.image} name={appt.patientName} size="lg" className="rounded-2xl" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-extrabold tracking-tight text-foreground">{appt.patientName}</h3>
                            {appt.patientAge ? <Badge tone="neutral">{appt.patientAge} yrs</Badge> : null}
                            {appt.patientGender ? <Badge tone="neutral">{labelize(appt.patientGender)}</Badge> : null}
                          </div>
                          <p className="mt-0.5 break-all text-xs font-medium text-muted-foreground">
                            {appt.patientEmail || appt.patient?.email || "No email"}
                            {appt.patientPhone || appt.patient?.phone ? ` · ${appt.patientPhone || appt.patient?.phone}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <StatusBadge status={appt.status} />
                            <StatusBadge status={appt.paymentStatus} />
                            <Badge tone="neutral">
                              <FileText className="h-3 w-3" aria-hidden="true" /> {appt.bookingRef}
                            </Badge>
                            {appt.rating ? (
                              <Badge tone="amber">
                                <Star className="h-3 w-3 fill-current" aria-hidden="true" /> {appt.rating}/5
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground lg:justify-end">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                          {formatDateKey(appt.dateKey)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                          {formatTime(appt.startTime)} – {formatTime(appt.endTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {appt.mode === "online" ? <Video className="h-4 w-4 text-primary" aria-hidden="true" /> : <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />}
                          {appt.mode === "online" ? "Online" : appt.clinicName || "In-person"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
                          {formatBDT(appt.fee)}
                        </span>
                      </div>
                    </div>

                    {appt.symptoms ? (
                      <div className="border-t border-border/70 bg-muted/20 px-5 py-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Reported symptoms / reason for visit</p>
                        <p className="mt-1 text-[13px] leading-relaxed text-foreground/90">{appt.symptoms}</p>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-4">
                      {actions.map((action) => {
                        const ActionIcon = action.icon;
                        return (
                          <Button
                            key={action.status}
                            size="sm"
                            variant={action.variant}
                            onClick={() => void changeStatus(appt, action.status)}
                            loading={busy && transitioning?.status === action.status}
                            disabled={Boolean(transitioning)}
                          >
                            {!(busy && transitioning?.status === action.status) ? <ActionIcon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                            {action.label}
                          </Button>
                        );
                      })}
                      <Button size="sm" variant="outline" onClick={() => void openChart(appt._id)}>
                        <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" /> {appt.status === "completed" || appt.status === "cancelled" ? "View record" : "Open chart & prescribe"}
                      </Button>
                      {canCancel ? (
                        <Button
                          size="sm"
                          variant="danger"
                          className="sm:ml-auto"
                          disabled={Boolean(transitioning)}
                          onClick={() => {
                            setCancelTarget(appt);
                            setCancelReason("");
                          }}
                        >
                          Cancel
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

      {/* ============================ EDIT SLOT MODAL ============================ */}
      <Modal
        open={Boolean(editSlot)}
        onClose={() => {
          if (!editSaving) setEditSlot(null);
        }}
        title="Edit consultation slot"
        description={editSlot ? `Currently ${formatDateKey(editSlot.dateKey)} · ${formatTime(editSlot.startTime)} – ${formatTime(editSlot.endTime)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditSlot(null)} disabled={editSaving}>
              Cancel
            </Button>
            <Button onClick={() => void handleUpdateSlot()} loading={editSaving}>
              {!editSaving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
              {editSaving ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Date" htmlFor="edit-slot-date" required>
            <Input
              id="edit-slot-date"
              type="date"
              min={localDateKey()}
              value={editForm.date}
              onChange={(e) => setEditForm((p) => ({ ...p, date: e.target.value }))}
              disabled={editSaving}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start time" htmlFor="edit-slot-start" required>
              <Input id="edit-slot-start" type="time" value={editForm.startTime} onChange={(e) => setEditForm((p) => ({ ...p, startTime: e.target.value }))} disabled={editSaving} />
            </Field>
            <Field label="End time" htmlFor="edit-slot-end" required>
              <Input id="edit-slot-end" type="time" value={editForm.endTime} onChange={(e) => setEditForm((p) => ({ ...p, endTime: e.target.value }))} disabled={editSaving} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fee (BDT)" htmlFor="edit-slot-fee" required>
              <Input id="edit-slot-fee" type="number" min={0} step={50} value={editForm.fee} onChange={(e) => setEditForm((p) => ({ ...p, fee: e.target.value }))} disabled={editSaving} />
            </Field>
            <Field label="Mode" htmlFor="edit-slot-mode" required>
              <Select id="edit-slot-mode" value={editForm.mode} onChange={(e) => setEditForm((p) => ({ ...p, mode: e.target.value as SlotFormState["mode"] }))} disabled={editSaving}>
                <option value="in-person">In-person</option>
                <option value="online">Online video</option>
              </Select>
            </Field>
          </div>
          <Alert tone="info">Changes are collision-checked against your other slots. A slot that gets booked while you edit will be protected automatically.</Alert>
        </div>
      </Modal>

      {/* =========================== DELETE SLOT MODAL =========================== */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Remove this slot?"
        description={deleteTarget ? `${formatDateKey(deleteTarget.dateKey)} · ${formatTime(deleteTarget.startTime)} – ${formatTime(deleteTarget.endTime)}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep slot
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteSlot()} loading={deleting}>
              {deleting ? "Removing…" : "Remove slot"}
            </Button>
          </>
        }
      >
        <Alert tone="warning">This slot will be removed from your schedule and patients won&apos;t be able to book it. This action cannot be undone.</Alert>
      </Modal>

      {/* ========================== CANCEL APPOINTMENT MODAL ========================== */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        title="Cancel this appointment?"
        description={cancelTarget ? `${cancelTarget.patientName} · ${formatDateKey(cancelTarget.dateKey)} at ${formatTime(cancelTarget.startTime)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>
              Keep appointment
            </Button>
            <Button variant="danger" onClick={() => void submitCancelAppointment()} loading={cancelling}>
              {cancelling ? "Cancelling…" : "Cancel appointment"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Alert tone="warning" title="The slot will be released and the patient notified in their dashboard">
            {cancelTarget?.paymentStatus === "paid"
              ? "The patient's payment will be marked as refunded and returned through their original payment channel."
              : "No payment has been made for this booking, so no refund is needed."}
          </Alert>
          <Field label="Reason for cancellation (optional, shared with the patient)" htmlFor="operator-cancel-reason">
            <Textarea
              id="operator-cancel-reason"
              rows={3}
              maxLength={400}
              placeholder="e.g. Emergency surgery scheduled — please rebook for another slot."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              disabled={cancelling}
            />
          </Field>
        </div>
      </Modal>

      {/* ============================ PATIENT CHART MODAL ============================ */}
      <Modal
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        title="Patient chart & consultation"
        description={chart ? `${chart.patientName} · ${chart.bookingRef} · ${formatDateKey(chart.dateKey)} ${formatTime(chart.startTime)}` : "Loading patient record…"}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setChartOpen(false)}>
              Close
            </Button>
            {chart ? (
              <Button onClick={() => void handleSaveNotes()} loading={notesSaving}>
                {!notesSaving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                {notesSaving ? "Saving…" : "Save notes"}
              </Button>
            ) : null}
          </>
        }
      >
        {chartLoading && !chart ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        ) : !chart ? (
          <Alert tone="danger">Could not load this patient record. Close the dialog and try again.</Alert>
        ) : (
          <div className="space-y-5">
            {/* Patient header */}
            <div className="rounded-2xl border border-border bg-muted/25 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <Avatar src={chart.patient?.image} name={chart.patientName} size="lg" className="rounded-2xl" />
                  <div>
                    <p className="text-base font-extrabold text-foreground">{chart.patientName}</p>
                    <p className="mt-0.5 break-all text-xs font-medium text-muted-foreground">
                      {chart.patientEmail || chart.patient?.email || "No email"}
                      {chart.patientPhone || chart.patient?.phone ? ` · ${chart.patientPhone || chart.patient?.phone}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {chart.patientAge ? <Badge tone="neutral">{chart.patientAge} yrs</Badge> : null}
                      {chart.patientGender ? <Badge tone="neutral">{labelize(chart.patientGender)}</Badge> : null}
                      {chart.patient?.city ? <Badge tone="neutral">{chart.patient.city}</Badge> : null}
                      <Badge tone="teal">{chart.department}</Badge>
                      {chart.mode === "online" ? <Badge tone="sky">Online video</Badge> : <Badge tone="teal">In-person</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={chart.status} />
                    <StatusBadge status={chart.paymentStatus} />
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {formatDateKey(chart.dateKey)} · {formatTime(chart.startTime)} – {formatTime(chart.endTime)} · {formatBDT(chart.fee)}
                  </p>
                </div>
              </div>

              {chart.symptoms ? (
                <div className="mt-4 rounded-xl border border-border bg-card px-3.5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Reported symptoms / reason for visit</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-foreground/90">{chart.symptoms}</p>
                </div>
              ) : (
                <p className="mt-4 text-xs text-muted-foreground">The patient didn&apos;t add a symptoms note for this visit.</p>
              )}

              {chart.cancellationReason ? (
                <p className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/8 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <span className="font-bold">Cancellation:</span> {chart.cancellationReason}
                  {chart.cancelledAt ? ` · ${formatTimestamp(chart.cancelledAt)}` : ""}
                </p>
              ) : null}
            </div>

            {/* Medical history */}
            <div className="rounded-2xl border border-border p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                <History className="h-4 w-4 text-primary" aria-hidden="true" /> Previous consultations at CareSync
              </h3>
              {chart.patientHistory && chart.patientHistory.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {chart.patientHistory.map((item) => (
                    <li key={item._id} className="rounded-xl border border-border bg-muted/20 px-3.5 py-2.5 text-[13px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          {formatDateKey(item.dateKey)} · {item.doctorName}
                        </span>
                        <Badge tone="neutral">{item.department || "Consultation"}</Badge>
                      </div>
                      {item.prescription?.diagnosis ? (
                        <p className="mt-1 text-muted-foreground">
                          <span className="font-semibold text-foreground">Diagnosis:</span> {item.prescription.diagnosis}
                        </p>
                      ) : null}
                      {item.symptoms ? <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">Symptoms: {item.symptoms}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[13px] text-muted-foreground">No earlier completed consultations with other CareSync specialists.</p>
              )}
            </div>

            {/* Consultation notes */}
            <div className="rounded-2xl border border-border p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" /> Consultation notes
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">Visible to the patient in their appointment details after you save.</p>
              <div className="mt-3 space-y-3.5">
                <Field label="Clinical notes" htmlFor="chart-notes">
                  <Textarea
                    id="chart-notes"
                    rows={4}
                    maxLength={4000}
                    placeholder="History, examination findings, assessment and plan…"
                    value={notesForm.consultationNotes}
                    onChange={(e) => setNotesForm((p) => ({ ...p, consultationNotes: e.target.value }))}
                    disabled={notesSaving}
                  />
                </Field>
                <Field label="Attached notes file URL (optional)" htmlFor="chart-notes-url" hint="Link to a PDF or image with investigation results or detailed notes.">
                  <Input
                    id="chart-notes-url"
                    type="url"
                    placeholder="https://…"
                    value={notesForm.notesFileUrl}
                    onChange={(e) => setNotesForm((p) => ({ ...p, notesFileUrl: e.target.value }))}
                    disabled={notesSaving}
                  />
                </Field>
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => void handleSaveNotes()} loading={notesSaving}>
                    {!notesSaving ? <Save className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                    {notesSaving ? "Saving…" : "Save notes"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Digital prescription */}
            <div className="rounded-2xl border border-border p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                    <Pill className="h-4 w-4 text-primary" aria-hidden="true" /> Digital prescription
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">Issue or update the prescription. The patient sees it immediately in their dashboard.</p>
                </div>
                {chart.prescription?.issuedAt ? <Badge tone="green">Issued {formatTimestamp(chart.prescription.issuedAt)}</Badge> : null}
              </div>

              {["pending", "cancelled"].includes(chart.status) ? (
                <Alert tone="warning" className="mt-3">
                  A prescription can only be issued once the booking is confirmed and the consultation is ready to begin (statuses: confirmed, in-progress or
                  completed). {chart.status === "pending" ? "Confirm this booking first." : "This appointment was cancelled."}
                </Alert>
              ) : (
                <div className="mt-4 space-y-4">
                  <Field label="Diagnosis" htmlFor="rx-diagnosis">
                    <Input
                      id="rx-diagnosis"
                      placeholder="e.g. Stage 1 hypertension, essential (I10)"
                      value={rxForm.diagnosis}
                      onChange={(e) => setRxForm((p) => ({ ...p, diagnosis: e.target.value }))}
                      disabled={rxSaving}
                    />
                  </Field>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-foreground">Medicines</p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setRxForm((p) => ({ ...p, medicines: [...p.medicines, { ...EMPTY_MEDICINE }] }))}
                        disabled={rxSaving || rxForm.medicines.length >= 20}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add medicine
                      </Button>
                    </div>
                    <div className="mt-2 space-y-2.5">
                      {rxForm.medicines.map((row, index) => (
                        <div key={index} className="rounded-xl border border-border bg-muted/20 p-3">
                          <div className="grid gap-2.5 sm:grid-cols-[1.3fr_0.9fr_1fr_0.9fr_auto] sm:items-end">
                            <Field label="Medicine name" htmlFor={`rx-name-${index}`}>
                              <Input
                                id={`rx-name-${index}`}
                                placeholder="e.g. Amlodipine 5 mg"
                                value={row.name}
                                onChange={(e) => updateMedicine(index, "name", e.target.value)}
                                disabled={rxSaving}
                              />
                            </Field>
                            <Field label="Dosage" htmlFor={`rx-dosage-${index}`}>
                              <Input
                                id={`rx-dosage-${index}`}
                                placeholder="1 tablet"
                                value={row.dosage}
                                onChange={(e) => updateMedicine(index, "dosage", e.target.value)}
                                disabled={rxSaving}
                              />
                            </Field>
                            <Field label="Frequency" htmlFor={`rx-freq-${index}`}>
                              <Input
                                id={`rx-freq-${index}`}
                                placeholder="Once daily after breakfast"
                                value={row.frequency}
                                onChange={(e) => updateMedicine(index, "frequency", e.target.value)}
                                disabled={rxSaving}
                              />
                            </Field>
                            <Field label="Duration" htmlFor={`rx-dur-${index}`}>
                              <Input
                                id={`rx-dur-${index}`}
                                placeholder="30 days"
                                value={row.duration}
                                onChange={(e) => updateMedicine(index, "duration", e.target.value)}
                                disabled={rxSaving}
                              />
                            </Field>
                            <button
                              type="button"
                              onClick={() => setRxForm((p) => ({ ...p, medicines: p.medicines.length > 1 ? p.medicines.filter((_, i) => i !== index) : [{ ...EMPTY_MEDICINE }] }))}
                              disabled={rxSaving}
                              aria-label={`Remove medicine row ${index + 1}`}
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                    <Field label="Advice / instructions" htmlFor="rx-advice">
                      <Textarea
                        id="rx-advice"
                        rows={3}
                        maxLength={1500}
                        placeholder="Lifestyle advice, tests to do before follow-up, warning signs…"
                        value={rxForm.advice}
                        onChange={(e) => setRxForm((p) => ({ ...p, advice: e.target.value }))}
                        disabled={rxSaving}
                      />
                    </Field>
                    <Field label="Follow-up date" htmlFor="rx-followup">
                      <Input
                        id="rx-followup"
                        type="date"
                        value={rxForm.followUpDate}
                        onChange={(e) => setRxForm((p) => ({ ...p, followUpDate: e.target.value }))}
                        disabled={rxSaving}
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button onClick={() => void handleSavePrescription()} loading={rxSaving}>
                      {!rxSaving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                      {rxSaving ? "Issuing prescription…" : chart.prescription?.issuedAt ? "Update prescription" : "Issue prescription"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Payment + review summary */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border p-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                  <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" /> Payment
                </h3>
                {chart.payment ? (
                  <dl className="mt-2.5 space-y-1.5 text-[13px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Amount</dt>
                      <dd className="font-bold text-foreground">{formatBDT(chart.payment.amount)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Status</dt>
                      <dd>
                        <StatusBadge status={chart.payment.status} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Gateway</dt>
                      <dd className="font-semibold text-foreground">{chart.payment.gateway === "sslcommerz" ? "SSLCommerz" : "Demo gateway"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Transaction</dt>
                      <dd className="break-all font-semibold text-foreground">{chart.payment.transactionId}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-[13px] text-muted-foreground">No payment record yet for this booking.</p>
                )}
              </div>
              <div className="rounded-2xl border border-border p-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                  <Star className="h-4 w-4 text-primary" aria-hidden="true" /> Patient feedback
                </h3>
                {chart.rating ? (
                  <div className="mt-2.5">
                    <Stars value={chart.rating} size={15} />
                    <p className="mt-1 text-[13px] font-semibold text-foreground">{chart.rating}/5</p>
                    {chart.reviewComment ? <p className="mt-1 text-[13px] italic leading-relaxed text-muted-foreground">“{chart.reviewComment}”</p> : null}
                  </div>
                ) : (
                  <p className="mt-2 text-[13px] text-muted-foreground">
                    {chart.status === "completed" ? "The patient hasn't rated this consultation yet." : "Patients can rate the visit once it is completed."}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function OperatorDashboardPage() {
  return (
    <RequireAuth roles={["operator"]}>
      <OperatorDashboardContent />
    </RequireAuth>
  );
}
