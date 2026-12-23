"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  BadgeCheck,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  FilterX,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  UserCheck,
  UserCog,
  UserX,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import { RevenueAreaChart, StatusDonutChart, TopSpecialtiesChart } from "@/components/dashboard/charts";
import { ChartCard, DashboardHero, StatCard, TabBar } from "@/components/dashboard/shared";
import { ACCENT_STYLES, DEPARTMENT_ICON_OPTIONS, DepartmentIcon, accentStyle } from "@/components/department-icon";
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
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Stars,
  Textarea,
  buttonClass,
} from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, toQuery } from "@/lib/api";
import type { AdminOverview, Appointment, Department, DoctorProfile, Payment, Ticket as SupportTicket, User } from "@/lib/types";
import { cn, formatBDT, formatDateKey, formatShortDate, formatTime, formatTimestamp, labelize, parseListInput } from "@/lib/utils";

type TabKey = "overview" | "verifications" | "users" | "appointments" | "transactions" | "departments" | "tickets";

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface AdminDoctorsResponse {
  data: DoctorProfile[];
  counts: { pending: number; approved: number; rejected: number };
}

interface AdminUsersResponse {
  data: User[];
  pagination: PaginationMeta;
}

interface AdminAppointmentsResponse {
  data: Appointment[];
  pagination: PaginationMeta;
}

interface AdminPaymentsResponse {
  data: Payment[];
  summary: { totalRevenue: number; paidTransactions: number };
}

interface DepartmentFormState {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  icon: string;
  accent: string;
  image: string;
  commonConditions: string;
  order: string;
  isActive: boolean;
}

const EMPTY_DEPARTMENT_FORM: DepartmentFormState = {
  name: "",
  slug: "",
  tagline: "",
  description: "",
  icon: "Stethoscope",
  accent: "teal",
  image: "",
  commonConditions: "",
  order: "0",
  isActive: true,
};

const BADGE_CHECK = { pending: "amber", approved: "green", rejected: "rose" } as const;

function TableSkeleton({ rows = 4, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2.5 p-5">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className="h-8 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

function userIdOf(u: User): string {
  return u.id || u._id || "";
}

/* ========================================================================== */
/*  Admin dashboard                                                           */
/* ========================================================================== */
function AdminDashboardContent() {
  const { user } = useAuth();
  const [tab, setTab] = useState<TabKey>("overview");

  /* ------------------------------ Overview ------------------------------ */
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const res = await api<{ data: AdminOverview }>("/analytics/admin/overview");
      setOverview(res.data);
    } catch (error) {
      setOverviewError(error instanceof Error ? error.message : "Could not load platform analytics.");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  /* ---------------------------- Verifications ---------------------------- */
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [docCounts, setDocCounts] = useState<AdminDoctorsResponse["counts"]>({ pending: 0, approved: 0, rejected: 0 });
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docStatusFilter, setDocStatusFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [docSearchInput, setDocSearchInput] = useState("");
  const [docSearch, setDocSearch] = useState("");
  const [docBusyId, setDocBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DoctorProfile | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const loadDoctors = useCallback(async () => {
    setDocsLoading(true);
    setDocsError(null);
    try {
      const res = await api<AdminDoctorsResponse>(
        `/admin/doctors${toQuery({ status: docStatusFilter === "all" ? undefined : docStatusFilter, search: docSearch || undefined })}`
      );
      setDoctors(res.data || []);
      setDocCounts(res.counts || { pending: 0, approved: 0, rejected: 0 });
    } catch (error) {
      setDocsError(error instanceof Error ? error.message : "Could not load specialist applications.");
    } finally {
      setDocsLoading(false);
    }
  }, [docStatusFilter, docSearch]);

  /* -------------------------------- Users -------------------------------- */
  const [users, setUsers] = useState<User[]>([]);
  const [usersPagination, setUsersPagination] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [usersPage, setUsersPage] = useState(1);
  const [userBusyId, setUserBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await api<AdminUsersResponse>(
        `/admin/users${toQuery({
          search: userSearch || undefined,
          role: userRoleFilter === "all" ? undefined : userRoleFilter,
          status: userStatusFilter === "all" ? undefined : userStatusFilter,
          page: usersPage,
          limit: 10,
        })}`
      );
      setUsers(res.data || []);
      setUsersPagination(res.pagination);
    } catch (error) {
      setUsersError(error instanceof Error ? error.message : "Could not load users.");
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, userRoleFilter, userStatusFilter, usersPage]);

  /* ----------------------------- Appointments ----------------------------- */
  const [adminAppts, setAdminAppts] = useState<Appointment[]>([]);
  const [apptsPagination, setApptsPagination] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [apptsLoading, setApptsLoading] = useState(true);
  const [apptsError, setApptsError] = useState<string | null>(null);
  const [apptSearchInput, setApptSearchInput] = useState("");
  const [apptSearch, setApptSearch] = useState("");
  const [apptStatusFilter, setApptStatusFilter] = useState("all");
  const [apptPage, setApptPage] = useState(1);

  const loadAdminAppointments = useCallback(async () => {
    setApptsLoading(true);
    setApptsError(null);
    try {
      const res = await api<AdminAppointmentsResponse>(
        `/admin/appointments${toQuery({
          search: apptSearch || undefined,
          status: apptStatusFilter === "all" ? undefined : apptStatusFilter,
          page: apptPage,
          limit: 10,
        })}`
      );
      setAdminAppts(res.data || []);
      setApptsPagination(res.pagination);
    } catch (error) {
      setApptsError(error instanceof Error ? error.message : "Could not load appointments.");
    } finally {
      setApptsLoading(false);
    }
  }, [apptSearch, apptStatusFilter, apptPage]);

  /* ----------------------------- Transactions ----------------------------- */
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paySummary, setPaySummary] = useState<AdminPaymentsResponse["summary"] | null>(null);
  const [paysLoading, setPaysLoading] = useState(true);
  const [paysError, setPaysError] = useState<string | null>(null);
  const [payStatusFilter, setPayStatusFilter] = useState("all");
  const [payGatewayFilter, setPayGatewayFilter] = useState("all");
  const [paySearchInput, setPaySearchInput] = useState("");
  const [paySearch, setPaySearch] = useState("");

  const loadPayments = useCallback(async () => {
    setPaysLoading(true);
    setPaysError(null);
    try {
      const res = await api<AdminPaymentsResponse>(
        `/payments/admin${toQuery({
          status: payStatusFilter === "all" ? undefined : payStatusFilter,
          gateway: payGatewayFilter === "all" ? undefined : payGatewayFilter,
          search: paySearch || undefined,
        })}`
      );
      setPayments(res.data || []);
      setPaySummary(res.summary);
    } catch (error) {
      setPaysError(error instanceof Error ? error.message : "Could not load transactions.");
    } finally {
      setPaysLoading(false);
    }
  }, [payStatusFilter, payGatewayFilter, paySearch]);

  /* ----------------------------- Departments ----------------------------- */
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptsLoading, setDeptsLoading] = useState(true);
  const [deptsError, setDeptsError] = useState<string | null>(null);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptEditing, setDeptEditing] = useState<Department | null>(null);
  const [deptForm, setDeptForm] = useState<DepartmentFormState>(EMPTY_DEPARTMENT_FORM);
  const [deptFormError, setDeptFormError] = useState<string | null>(null);
  const [deptSaving, setDeptSaving] = useState(false);
  const [deptDeleteTarget, setDeptDeleteTarget] = useState<Department | null>(null);
  const [deptDeleting, setDeptDeleting] = useState(false);

  const loadDepartments = useCallback(async () => {
    setDeptsLoading(true);
    setDeptsError(null);
    try {
      const res = await api<{ data: Department[] }>("/departments?all=true", { token: null });
      setDepartments(res.data || []);
    } catch (error) {
      setDeptsError(error instanceof Error ? error.message : "Could not load departments.");
    } finally {
      setDeptsLoading(false);
    }
  }, []);

  /* -------------------------------- Tickets -------------------------------- */
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [ticketStatusFilter, setTicketStatusFilter] = useState("all");
  const [ticketBusyId, setTicketBusyId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setTicketsLoading(true);
    setTicketsError(null);
    try {
      const res = await api<{ data: SupportTicket[] }>("/admin/tickets");
      setTickets(res.data || []);
    } catch (error) {
      setTicketsError(error instanceof Error ? error.message : "Could not load support tickets.");
    } finally {
      setTicketsLoading(false);
    }
  }, []);

  /* ------------------------- Debounced search inputs ------------------------- */
  useEffect(() => {
    const timer = setTimeout(() => setDocSearch(docSearchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [docSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUserSearch(userSearchInput.trim());
      setUsersPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [userSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setApptSearch(apptSearchInput.trim());
      setApptPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [apptSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => setPaySearch(paySearchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [paySearchInput]);

  /* ------------------------------ Initial load ------------------------------ */
  const initialised = useRef(false);
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    void loadOverview();
    void loadDoctors();
  }, [loadOverview, loadDoctors]);

  /* ------------------------- Tab-driven data loading ------------------------- */
  useEffect(() => {
    if (tab === "overview") void loadOverview();
    else if (tab === "verifications") void loadDoctors();
    else if (tab === "users") void loadUsers();
    else if (tab === "appointments") void loadAdminAppointments();
    else if (tab === "transactions") void loadPayments();
    else if (tab === "departments") void loadDepartments();
    else if (tab === "tickets") void loadTickets();
  }, [tab, loadOverview, loadDoctors, loadUsers, loadAdminAppointments, loadPayments, loadDepartments, loadTickets]);

  /* ---------------------------- Doctor actions ---------------------------- */
  const refreshAfterDoctorChange = async () => {
    await loadDoctors();
    void loadOverview();
  };

  const approveDoctor = async (profile: DoctorProfile) => {
    if (docBusyId) return;
    setDocBusyId(profile._id);
    try {
      const res = await api<{ message: string }>(`/admin/doctors/${profile._id}/verification`, {
        method: "PATCH",
        body: { action: "approve" },
      });
      toast.success(res.message || `${profile.name} has been approved`);
      await refreshAfterDoctorChange();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not approve this specialist.");
    } finally {
      setDocBusyId(null);
    }
  };

  const submitRejectDoctor = async () => {
    if (!rejectTarget || rejecting) return;
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejecting this application.");
      return;
    }
    setRejecting(true);
    try {
      const res = await api<{ message: string }>(`/admin/doctors/${rejectTarget._id}/verification`, {
        method: "PATCH",
        body: { action: "reject", reason: rejectReason.trim() },
      });
      toast.success(res.message || "Application rejected");
      setRejectTarget(null);
      setRejectReason("");
      await refreshAfterDoctorChange();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reject this application.");
    } finally {
      setRejecting(false);
    }
  };

  const toggleDoctorBadge = async (profile: DoctorProfile) => {
    if (docBusyId) return;
    setDocBusyId(profile._id);
    try {
      const res = await api<{ message: string }>(`/admin/doctors/${profile._id}/verify-badge`, {
        method: "PATCH",
        body: { isVerified: !profile.isVerified },
      });
      toast.success(res.message || "Verification badge updated");
      await loadDoctors();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the verification badge.");
    } finally {
      setDocBusyId(null);
    }
  };

  /* ------------------------------ User actions ------------------------------ */
  const toggleSuspendUser = async (target: User) => {
    const id = userIdOf(target);
    if (!id || userBusyId) return;
    setUserBusyId(id);
    try {
      const res = await api<{ message: string }>(`/admin/users/${id}/suspend`, {
        method: "PATCH",
        body: { suspend: !target.isSuspended, reason: target.isSuspended ? "" : "Suspended by admin from the admin console" },
      });
      toast.success(res.message || (target.isSuspended ? "Account reactivated" : "Account suspended"));
      await loadUsers();
      void loadDoctors();
      void loadOverview();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this account.");
    } finally {
      setUserBusyId(null);
    }
  };

  const changeUserRole = async (target: User, role: string) => {
    const id = userIdOf(target);
    if (!id || role === target.role || userBusyId) return;
    setUserBusyId(id);
    try {
      const res = await api<{ message: string }>(`/admin/users/${id}/role`, {
        method: "PATCH",
        body: { role },
      });
      toast.success(res.message || "User role updated");
      await loadUsers();
      void loadDoctors();
      void loadOverview();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change this user's role.");
    } finally {
      setUserBusyId(null);
    }
  };

  /* --------------------------- Department actions --------------------------- */
  const openCreateDepartment = () => {
    setDeptEditing(null);
    setDeptForm(EMPTY_DEPARTMENT_FORM);
    setDeptFormError(null);
    setDeptModalOpen(true);
  };

  const openEditDepartment = (dept: Department) => {
    setDeptEditing(dept);
    setDeptForm({
      name: dept.name || "",
      slug: dept.slug || "",
      tagline: dept.tagline || "",
      description: dept.description || "",
      icon: dept.icon || "Stethoscope",
      accent: dept.accent || "teal",
      image: dept.image || "",
      commonConditions: (dept.commonConditions || []).join(", "),
      order: String(dept.order ?? 0),
      isActive: Boolean(dept.isActive),
    });
    setDeptFormError(null);
    setDeptModalOpen(true);
  };

  const submitDepartment = async (event: FormEvent) => {
    event.preventDefault();
    if (deptSaving) return;
    const name = deptForm.name.trim();
    if (name.length < 2) {
      setDeptFormError("Department name must be at least 2 characters.");
      return;
    }
    const slug = deptForm.slug.trim().toLowerCase();
    if (slug && !/^[a-z0-9-]+$/.test(slug)) {
      setDeptFormError("Slug can only contain lowercase letters, numbers and hyphens.");
      return;
    }
    const image = deptForm.image.trim();
    if (image && !/^https?:\/\/\S+$/i.test(image)) {
      setDeptFormError("Image must be a valid URL starting with http:// or https://");
      return;
    }
    const orderNum = Number(deptForm.order);
    if (Number.isNaN(orderNum) || orderNum < 0 || orderNum > 999) {
      setDeptFormError("Display order must be a number between 0 and 999.");
      return;
    }

    setDeptFormError(null);
    setDeptSaving(true);
    try {
      const body = {
        name,
        slug: slug || undefined,
        tagline: deptForm.tagline.trim(),
        description: deptForm.description.trim(),
        icon: deptForm.icon,
        accent: deptForm.accent,
        image,
        commonConditions: parseListInput(deptForm.commonConditions),
        order: Math.round(orderNum),
        isActive: deptForm.isActive,
      };
      const res = deptEditing
        ? await api<{ message: string }>(`/departments/${deptEditing._id}`, { method: "PUT", body })
        : await api<{ message: string }>("/departments", { method: "POST", body });
      toast.success(res.message || (deptEditing ? "Department updated successfully" : "Department created successfully"));
      setDeptModalOpen(false);
      await loadDepartments();
      void loadOverview();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save the department.";
      setDeptFormError(message);
      toast.error(message);
    } finally {
      setDeptSaving(false);
    }
  };

  const submitDeleteDepartment = async () => {
    if (!deptDeleteTarget || deptDeleting) return;
    setDeptDeleting(true);
    try {
      const res = await api<{ message: string }>(`/departments/${deptDeleteTarget._id}`, { method: "DELETE" });
      toast.success(res.message || "Department deleted successfully");
      setDeptDeleteTarget(null);
      await loadDepartments();
      void loadOverview();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this department.");
    } finally {
      setDeptDeleting(false);
    }
  };

  /* ------------------------------- Ticket action ------------------------------- */
  const updateTicketStatus = async (ticket: SupportTicket, status: "open" | "in-review" | "resolved") => {
    if (ticketBusyId) return;
    setTicketBusyId(ticket._id);
    try {
      const res = await api<{ message: string }>(`/admin/tickets/${ticket._id}`, {
        method: "PATCH",
        body: { status },
      });
      toast.success(res.message || "Support ticket updated");
      await loadTickets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the ticket status.");
    } finally {
      setTicketBusyId(null);
    }
  };

  /* -------------------------------- Derived -------------------------------- */
  const tabs = [
    { key: "overview" as TabKey, label: "Overview", icon: Activity },
    { key: "verifications" as TabKey, label: "Verifications", icon: BadgeCheck, count: docCounts.pending },
    { key: "users" as TabKey, label: "Users", icon: Users },
    { key: "appointments" as TabKey, label: "Appointments", icon: CalendarDays },
    { key: "transactions" as TabKey, label: "Transactions", icon: CreditCard },
    { key: "departments" as TabKey, label: "Departments", icon: Building2 },
    { key: "tickets" as TabKey, label: "Tickets", icon: Ticket },
  ];

  const docStatusTabs: { key: "pending" | "approved" | "rejected" | "all"; label: string; count: number }[] = [
    { key: "pending", label: "Pending review", count: docCounts.pending },
    { key: "approved", label: "Approved", count: docCounts.approved },
    { key: "rejected", label: "Rejected", count: docCounts.rejected },
    { key: "all", label: "All applications", count: docCounts.pending + docCounts.approved + docCounts.rejected },
  ];

  const filteredTickets = useMemo(
    () => (ticketStatusFilter === "all" ? tickets : tickets.filter((t) => t.status === ticketStatusFilter)),
    [tickets, ticketStatusFilter]
  );

  const ticketCounts = useMemo(
    () => ({
      all: tickets.length,
      open: tickets.filter((t) => t.status === "open").length,
      "in-review": tickets.filter((t) => t.status === "in-review").length,
      resolved: tickets.filter((t) => t.status === "resolved").length,
    }),
    [tickets]
  );

  const myId = user ? user.id || user._id || "" : "";

  /* --------------------------------- Render --------------------------------- */
  return (
    <div className="space-y-7">
      <DashboardHero
        eyebrow="Admin console"
        title="Platform command centre"
        subtitle="Verify specialists, govern user roles, audit every appointment and transaction, manage clinical departments and respond to patient support tickets."
        right={
          <div className="flex flex-wrap gap-2">
            <Badge tone="teal" className="h-9 px-3.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Signed in as {user?.name || "Admin"}
            </Badge>
            <Button variant="outline" size="sm" className="h-9" onClick={() => void loadOverview()}>
              <RefreshCw className={`h-3.5 w-3.5 ${overviewLoading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh data
            </Button>
          </div>
        }
      />

      <TabBar tabs={tabs} active={tab} onChange={setTab} label="Admin console sections" />

      {/* ================================ OVERVIEW ================================ */}
      {tab === "overview" ? (
        overviewLoading && !overview ? (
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
        ) : overviewError ? (
          <Alert tone="danger" title="Couldn't load platform analytics">
            {overviewError}{" "}
            <button type="button" onClick={() => void loadOverview()} className="cursor-pointer font-bold underline underline-offset-2">
              Try again
            </button>
          </Alert>
        ) : overview ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Registered users"
                value={overview.users.totalUsers}
                hint={`${overview.users.patients} patients · ${overview.users.operators} specialists · ${overview.users.admins} admins · ${overview.users.suspended} suspended`}
                icon={Users}
                tone="teal"
              />
              <StatCard
                label="Appointments"
                value={overview.appointments.totalAppointments}
                hint={`${overview.appointments.activeAppointments} active · ${overview.appointments.completedAppointments} completed · ${overview.appointments.cancelledAppointments} cancelled · avg rating ${overview.appointments.avgRating ? overview.appointments.avgRating.toFixed(1) : "—"}`}
                icon={CalendarDays}
                tone="sky"
              />
              <StatCard
                label="Platform revenue"
                value={formatBDT(overview.revenue.totalRevenue)}
                hint={`${overview.revenue.paidTransactions} paid transactions · ${overview.departmentsCount} active departments`}
                icon={Wallet}
                tone="emerald"
              />
              <StatCard
                label="Pending verifications"
                value={overview.verification.pending}
                hint={`${overview.verification.approved} approved · ${overview.verification.rejected} rejected · ${overview.verification.totalSpecialists} specialist profiles`}
                icon={BadgeCheck}
                tone={overview.verification.pending > 0 ? "amber" : "slate"}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Monthly platform revenue" subtitle="Paid consultation value aggregated from successful transactions">
                <RevenueAreaChart data={overview.monthlyRevenue.map((m) => ({ label: m.label, revenue: m.revenue }))} />
              </ChartCard>
              <ChartCard title="Top specialties by appointment volume" subtitle="Where patients are booking most across CareSync">
                <TopSpecialtiesChart data={overview.topSpecialties} />
              </ChartCard>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              {/* Top doctors */}
              <ChartCard title="Top performing specialists" subtitle="Ranked by appointment volume and patient ratings">
                {overview.topDoctors.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center text-sm text-muted-foreground">
                    No specialist activity recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                          <th className="pb-2.5 pr-3 font-bold">Specialist</th>
                          <th className="pb-2.5 pr-3 font-bold">Department</th>
                          <th className="pb-2.5 pr-3 text-right font-bold">Visits</th>
                          <th className="pb-2.5 pr-3 text-right font-bold">Revenue</th>
                          <th className="pb-2.5 text-right font-bold">Rating</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {overview.topDoctors.map((doc, idx) => (
                          <tr key={doc.doctorId}>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2.5">
                                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-extrabold text-primary dark:text-accent">
                                  {idx + 1}
                                </span>
                                <span className="font-bold text-foreground">{doc.doctorName}</span>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <Badge tone="teal">{doc.department}</Badge>
                            </td>
                            <td className="py-3 pr-3 text-right font-semibold text-foreground">{doc.appointments}</td>
                            <td className="py-3 pr-3 text-right font-semibold text-foreground">{formatBDT(doc.revenue)}</td>
                            <td className="py-3 text-right">
                              <span className="inline-flex items-center justify-end gap-1 font-semibold text-foreground">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                                {doc.avgRating ? doc.avgRating.toFixed(1) : "—"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </ChartCard>

              <ChartCard title="Verification pipeline" subtitle="Specialist onboarding status">
                <StatusDonutChart
                  data={[
                    { name: "Approved", value: overview.verification.approved },
                    { name: "Pending", value: overview.verification.pending },
                    { name: "Rejected", value: overview.verification.rejected },
                  ]}
                />
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-500/10 px-2 py-2">
                    <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">{overview.verification.approved}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Approved</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 px-2 py-2">
                    <p className="text-lg font-extrabold text-amber-700 dark:text-amber-300">{overview.verification.pending}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Pending</p>
                  </div>
                  <div className="rounded-xl bg-rose-500/10 px-2 py-2">
                    <p className="text-lg font-extrabold text-rose-700 dark:text-rose-300">{overview.verification.rejected}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Rejected</p>
                  </div>
                </div>
              </ChartCard>
            </div>

            {/* Recent appointments */}
            <ChartCard
              title="Recent bookings across the platform"
              subtitle="Latest appointment activity"
              action={
                <button
                  type="button"
                  onClick={() => setTab("appointments")}
                  className="cursor-pointer text-xs font-bold text-primary underline-offset-4 hover:underline dark:text-accent"
                >
                  View all appointments
                </button>
              }
            >
              {overview.recentAppointments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center text-sm text-muted-foreground">
                  No appointments have been booked yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="pb-2.5 pr-3 font-bold">Booking</th>
                        <th className="pb-2.5 pr-3 font-bold">Patient</th>
                        <th className="pb-2.5 pr-3 font-bold">Specialist</th>
                        <th className="pb-2.5 pr-3 font-bold">Schedule</th>
                        <th className="pb-2.5 pr-3 font-bold">Status</th>
                        <th className="pb-2.5 text-right font-bold">Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {overview.recentAppointments.map((appt) => (
                        <tr key={appt._id || appt.bookingRef}>
                          <td className="py-3 pr-3 font-mono text-xs font-bold text-foreground">{appt.bookingRef}</td>
                          <td className="py-3 pr-3 font-semibold text-foreground">{appt.patientName}</td>
                          <td className="py-3 pr-3">
                            <span className="font-semibold text-foreground">{appt.doctorName}</span>
                            {appt.department ? <span className="block text-[11px] text-muted-foreground">{appt.department}</span> : null}
                          </td>
                          <td className="py-3 pr-3 text-xs text-muted-foreground">
                            {appt.dateKey ? formatDateKey(appt.dateKey) : "—"}
                            {appt.startTime ? ` · ${formatTime(appt.startTime)}` : ""}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex flex-wrap gap-1.5">
                              <StatusBadge status={appt.status} />
                              <StatusBadge status={appt.paymentStatus} />
                            </div>
                          </td>
                          <td className="py-3 text-right font-bold text-foreground">{formatBDT(appt.fee)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </ChartCard>
          </div>
        ) : null
      ) : null}

      {/* ============================== VERIFICATIONS ============================== */}
      {tab === "verifications" ? (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
                {docStatusTabs.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDocStatusFilter(item.key)}
                    aria-pressed={docStatusFilter === item.key}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97]",
                      docStatusFilter === item.key
                        ? "border-primary/40 bg-primary-soft text-primary dark:text-accent"
                        : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    )}
                  >
                    {item.label}
                    <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none", docStatusFilter === item.key ? "bg-primary/15" : "bg-muted")}>{item.count}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-1 gap-2 lg:max-w-md lg:justify-end">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    type="search"
                    placeholder="Search name, BMDC no., department…"
                    className="pl-10"
                    value={docSearchInput}
                    onChange={(e) => setDocSearchInput(e.target.value)}
                    aria-label="Search specialist applications"
                  />
                </div>
                <Button variant="outline" size="icon" onClick={() => void loadDoctors()} aria-label="Refresh specialist applications" disabled={docsLoading}>
                  <RefreshCw className={`h-4 w-4 ${docsLoading ? "animate-spin" : ""}`} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>

          {docsLoading ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Card key={i} className="p-5">
                  <div className="flex gap-3.5">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                  <Skeleton className="mt-4 h-20 w-full" />
                  <Skeleton className="mt-4 h-9 w-full" />
                </Card>
              ))}
            </div>
          ) : docsError ? (
            <Alert tone="danger" title="Couldn't load specialist applications">
              {docsError}{" "}
              <button type="button" onClick={() => void loadDoctors()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : doctors.length === 0 ? (
            <EmptyState
              icon={<BadgeCheck className="h-6 w-6" aria-hidden="true" />}
              title={docStatusFilter === "pending" ? "Verification queue is clear" : "No specialist applications found"}
              description={
                docSearch
                  ? "No applications match your search. Try a different name, BMDC number or department."
                  : docStatusFilter === "pending"
                    ? "Every specialist application has been reviewed. New applications will appear here automatically."
                    : "Try another status filter to see more specialist applications."
              }
              action={
                docSearch ? (
                  <Button variant="outline" onClick={() => setDocSearchInput("")}>
                    Clear search
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {doctors.map((doc) => {
                const busy = docBusyId === doc._id;
                const docId = doc.userId || doc._id;
                const hasDocs = Boolean(doc.licenseDocumentUrl || doc.certificateUrl);
                return (
                  <Card key={doc._id} className="flex h-full flex-col overflow-hidden">
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <Avatar src={doc.image} name={doc.name} size="lg" className="rounded-2xl" />
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold tracking-tight text-foreground">{doc.name}</h3>
                            <p className="break-all text-xs font-medium text-muted-foreground">{doc.email || doc.account?.email || "No email on file"}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <Badge tone="teal">{doc.department}</Badge>
                              <Badge tone={BADGE_CHECK[doc.verificationStatus]}>
                                {doc.verificationStatus === "pending" ? "Pending review" : labelize(doc.verificationStatus)}
                              </Badge>
                              {doc.isVerified ? (
                                <Badge tone="green">
                                  <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Badge active
                                </Badge>
                              ) : null}
                              {doc.account?.isSuspended || doc.userSuspended ? <Badge tone="rose">Account suspended</Badge> : null}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-right">
                          <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Fee</span>
                          <span className="text-base font-extrabold text-foreground">{formatBDT(doc.consultationFee)}</span>
                        </span>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-2xl border border-border bg-muted/25 p-3.5 text-[13px]">
                        <div>
                          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">BMDC / Licence</dt>
                          <dd className="mt-0.5 break-words font-semibold text-foreground">{doc.bmdcRegNo || doc.licenseNumber || "Not provided"}</dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Experience</dt>
                          <dd className="mt-0.5 font-semibold text-foreground">{doc.experienceYears ? `${doc.experienceYears} years` : "Not specified"}</dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Clinic / chamber</dt>
                          <dd className="mt-0.5 font-semibold text-foreground">{doc.clinicName || "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">City</dt>
                          <dd className="mt-0.5 font-semibold text-foreground">{doc.city || "—"}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Applied</dt>
                          <dd className="mt-0.5 font-semibold text-foreground">
                            {formatTimestamp(doc.createdAt)}
                            {doc.designation ? ` · ${doc.designation}` : ""}
                          </dd>
                        </div>
                      </dl>

                      {doc.about ? <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{doc.about}</p> : null}

                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        {doc.licenseDocumentUrl ? (
                          <a
                            href={doc.licenseDocumentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground dark:text-accent"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Licence document <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : null}
                        {doc.certificateUrl ? (
                          <a
                            href={doc.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary/40"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Board certificate <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : null}
                        {!hasDocs ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> No documents attached
                          </span>
                        ) : null}
                        {doc.verificationStatus === "approved" && docId ? (
                          <a href={`/specialists/${docId}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-primary underline-offset-4 hover:underline dark:text-accent">
                            View public profile
                          </a>
                        ) : null}
                      </div>

                      {doc.verificationStatus === "rejected" && doc.rejectionReason ? (
                        <p className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                          <span className="font-bold">Rejection reason:</span> {doc.rejectionReason}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/25 px-5 py-4">
                      {doc.verificationStatus === "pending" ? (
                        <>
                          <Button size="sm" variant="success" onClick={() => void approveDoctor(doc)} loading={busy} disabled={docBusyId !== null && !busy}>
                            {!busy ? <UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null} Approve &amp; publish
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={docBusyId !== null}
                            onClick={() => {
                              setRejectTarget(doc);
                              setRejectReason("");
                            }}
                          >
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                          </Button>
                        </>
                      ) : null}
                      {doc.verificationStatus === "approved" ? (
                        <>
                          <Button size="sm" variant={doc.isVerified ? "outline" : "success"} onClick={() => void toggleDoctorBadge(doc)} loading={busy} disabled={docBusyId !== null && !busy}>
                            {!busy ? <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                            {doc.isVerified ? "Remove verified badge" : "Grant verified badge"}
                          </Button>
                          <span className="text-[11px] font-medium text-muted-foreground">
                            Approved {doc.verifiedAt ? formatShortDate(doc.verifiedAt) : ""}
                          </span>
                        </>
                      ) : null}
                      {doc.verificationStatus === "rejected" ? (
                        <Button size="sm" variant="outline" onClick={() => void approveDoctor(doc)} loading={busy} disabled={docBusyId !== null && !busy}>
                          {!busy ? <UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null} Approve anyway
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

      {/* ================================== USERS ================================== */}
      {tab === "users" ? (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_160px_160px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  placeholder="Search name, email, phone or city…"
                  className="pl-10"
                  value={userSearchInput}
                  onChange={(e) => setUserSearchInput(e.target.value)}
                  aria-label="Search users"
                />
              </div>
              <Select
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUsersPage(1);
                }}
                aria-label="Filter users by role"
              >
                <option value="all">All roles</option>
                <option value="user">Patients</option>
                <option value="operator">Specialists</option>
                <option value="admin">Admins</option>
              </Select>
              <Select
                value={userStatusFilter}
                onChange={(e) => {
                  setUserStatusFilter(e.target.value);
                  setUsersPage(1);
                }}
                aria-label="Filter users by account status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </Select>
              <Button variant="outline" onClick={() => void loadUsers()} loading={usersLoading} className="sm:col-span-2 lg:col-span-1">
                {!usersLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null} Refresh
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            {usersLoading ? (
              <TableSkeleton rows={5} cols={5} />
            ) : usersError ? (
              <div className="p-5">
                <Alert tone="danger" title="Couldn't load users">
                  {usersError}{" "}
                  <button type="button" onClick={() => void loadUsers()} className="cursor-pointer font-bold underline underline-offset-2">
                    Try again
                  </button>
                </Alert>
              </div>
            ) : users.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Users className="h-6 w-6" aria-hidden="true" />}
                  title="No users match these filters"
                  description="Try clearing the search term or choosing a different role or status."
                  action={
                    <Button
                      variant="outline"
                      onClick={() => {
                        setUserSearchInput("");
                        setUserRoleFilter("all");
                        setUserStatusFilter("all");
                      }}
                    >
                      <FilterX className="h-4 w-4" aria-hidden="true" /> Clear filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="px-5 py-3 font-bold">User</th>
                        <th className="px-3 py-3 font-bold">Role</th>
                        <th className="px-3 py-3 font-bold">Status</th>
                        <th className="px-3 py-3 font-bold">Joined</th>
                        <th className="px-5 py-3 text-right font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {users.map((u) => {
                        const id = userIdOf(u);
                        const isSelf = id === myId;
                        const isAdminAccount = u.role === "admin";
                        const protectedAccount = isSelf || isAdminAccount;
                        const busy = userBusyId === id;
                        return (
                          <tr key={id || u.email} className="align-middle">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <Avatar src={u.image} name={u.name} size="sm" className="ring-0" />
                                <div className="min-w-0">
                                  <p className="truncate font-bold text-foreground">
                                    {u.name} {isSelf ? <span className="text-[11px] font-semibold text-primary dark:text-accent">(you)</span> : null}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                                  {(u.phone || u.city) && (
                                    <p className="truncate text-[11px] text-muted-foreground">{[u.phone, u.city].filter(Boolean).join(" · ")}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3.5">
                              {isAdminAccount ? (
                                <Badge tone="teal">
                                  <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Admin
                                </Badge>
                              ) : (
                                <Select
                                  value={u.role}
                                  onChange={(e) => void changeUserRole(u, e.target.value)}
                                  disabled={busy || userBusyId !== null}
                                  aria-label={`Change role for ${u.name}`}
                                  className="h-9 w-33 text-xs font-semibold"
                                >
                                  <option value="user">Patient</option>
                                  <option value="operator">Specialist</option>
                                  <option value="admin">Admin</option>
                                </Select>
                              )}
                            </td>
                            <td className="px-3 py-3.5">
                              {u.isSuspended ? (
                                <Badge tone="rose">
                                  <Ban className="h-3 w-3" aria-hidden="true" /> Suspended
                                </Badge>
                              ) : (
                                <Badge tone="green">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Active
                                </Badge>
                              )}
                            </td>
                            <td className="px-3 py-3.5 text-xs font-medium text-muted-foreground">{formatShortDate(u.createdAt)}</td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center justify-end gap-2">
                                {protectedAccount ? (
                                  <span className="text-[11px] font-semibold text-muted-foreground">{isSelf ? "Your account" : "Protected"}</span>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant={u.isSuspended ? "success" : "danger"}
                                    onClick={() => void toggleSuspendUser(u)}
                                    loading={busy}
                                    disabled={userBusyId !== null && !busy}
                                  >
                                    {!busy ? u.isSuspended ? <UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> : <UserX className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                                    {u.isSuspended ? "Reactivate" : "Suspend"}
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-4 sm:flex-row">
                  <p className="text-xs text-muted-foreground">
                    Showing <span className="font-bold text-foreground">{users.length}</span> of{" "}
                    <span className="font-bold text-foreground">{usersPagination.total}</span> users · page {usersPagination.page} of{" "}
                    {usersPagination.totalPages}
                  </p>
                  <Pagination page={usersPagination.page} totalPages={usersPagination.totalPages} onPage={setUsersPage} />
                </div>
              </>
            )}
          </Card>
        </div>
      ) : null}

      {/* =============================== APPOINTMENTS =============================== */}
      {tab === "appointments" ? (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_180px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  placeholder="Search booking ref, patient, doctor or department…"
                  className="pl-10"
                  value={apptSearchInput}
                  onChange={(e) => setApptSearchInput(e.target.value)}
                  aria-label="Search appointments"
                />
              </div>
              <Select
                value={apptStatusFilter}
                onChange={(e) => {
                  setApptStatusFilter(e.target.value);
                  setApptPage(1);
                }}
                aria-label="Filter appointments by status"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              <Button variant="outline" onClick={() => void loadAdminAppointments()} loading={apptsLoading}>
                {!apptsLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null} Refresh
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            {apptsLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : apptsError ? (
              <div className="p-5">
                <Alert tone="danger" title="Couldn't load appointments">
                  {apptsError}{" "}
                  <button type="button" onClick={() => void loadAdminAppointments()} className="cursor-pointer font-bold underline underline-offset-2">
                    Try again
                  </button>
                </Alert>
              </div>
            ) : adminAppts.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
                  title="No appointments found"
                  description="No bookings match the current search and status filter."
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[960px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="px-5 py-3 font-bold">Booking</th>
                        <th className="px-3 py-3 font-bold">Patient</th>
                        <th className="px-3 py-3 font-bold">Specialist</th>
                        <th className="px-3 py-3 font-bold">Schedule</th>
                        <th className="px-3 py-3 font-bold">Status</th>
                        <th className="px-5 py-3 text-right font-bold">Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {adminAppts.map((appt) => (
                        <tr key={appt._id} className="align-middle">
                          <td className="px-5 py-3.5">
                            <p className="font-mono text-xs font-bold text-foreground">{appt.bookingRef}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">Created {formatTimestamp(appt.createdAt)}</p>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-semibold text-foreground">{appt.patientName}</p>
                            <p className="break-all text-[11px] text-muted-foreground">{appt.patientEmail || "—"}</p>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-semibold text-foreground">{appt.doctorName}</p>
                            <p className="text-[11px] text-muted-foreground">{appt.department || "—"}</p>
                          </td>
                          <td className="px-3 py-3.5 text-xs text-muted-foreground">
                            <span className="block font-semibold text-foreground">{formatDateKey(appt.dateKey)}</span>
                            {formatTime(appt.startTime)} – {formatTime(appt.endTime)} · {appt.mode === "online" ? "Online" : "In-person"}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              <StatusBadge status={appt.status} />
                              <StatusBadge status={appt.paymentStatus} />
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold text-foreground">{formatBDT(appt.fee)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-4 sm:flex-row">
                  <p className="text-xs text-muted-foreground">
                    Showing <span className="font-bold text-foreground">{adminAppts.length}</span> of{" "}
                    <span className="font-bold text-foreground">{apptsPagination.total}</span> appointments · page {apptsPagination.page} of{" "}
                    {apptsPagination.totalPages}
                  </p>
                  <Pagination page={apptsPagination.page} totalPages={apptsPagination.totalPages} onPage={setApptPage} />
                </div>
              </>
            )}
          </Card>
        </div>
      ) : null}

      {/* =============================== TRANSACTIONS =============================== */}
      {tab === "transactions" ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Total paid revenue"
              value={formatBDT(paySummary?.totalRevenue ?? 0)}
              hint="Sum of all currently paid transactions across CareSync"
              icon={Wallet}
              tone="emerald"
            />
            <StatCard
              label="Paid transactions"
              value={paySummary?.paidTransactions ?? 0}
              hint="Refunded, failed, cancelled and unpaid attempts are excluded from revenue"
              icon={CreditCard}
              tone="teal"
            />
          </div>

          <Card className="p-4 sm:p-5">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_160px_160px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  placeholder="Search txn id, booking ref, patient or doctor…"
                  className="pl-10"
                  value={paySearchInput}
                  onChange={(e) => setPaySearchInput(e.target.value)}
                  aria-label="Search transactions"
                />
              </div>
              <Select value={payStatusFilter} onChange={(e) => setPayStatusFilter(e.target.value)} aria-label="Filter transactions by status">
                <option value="all">All statuses</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </Select>
              <Select value={payGatewayFilter} onChange={(e) => setPayGatewayFilter(e.target.value)} aria-label="Filter transactions by gateway">
                <option value="all">All gateways</option>
                <option value="sslcommerz">SSLCommerz</option>
                <option value="demo">Demo gateway</option>
              </Select>
              <Button variant="outline" onClick={() => void loadPayments()} loading={paysLoading} className="sm:col-span-2 lg:col-span-1">
                {!paysLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null} Refresh
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            {paysLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : paysError ? (
              <div className="p-5">
                <Alert tone="danger" title="Couldn't load transactions">
                  {paysError}{" "}
                  <button type="button" onClick={() => void loadPayments()} className="cursor-pointer font-bold underline underline-offset-2">
                    Try again
                  </button>
                </Alert>
              </div>
            ) : payments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<CreditCard className="h-6 w-6" aria-hidden="true" />}
                  title="No transactions found"
                  description="No payment records match the current filters."
                  action={
                    <Button
                      variant="outline"
                      onClick={() => {
                        setPaySearchInput("");
                        setPayStatusFilter("all");
                        setPayGatewayFilter("all");
                      }}
                    >
                      <FilterX className="h-4 w-4" aria-hidden="true" /> Clear filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="px-5 py-3 font-bold">Transaction</th>
                        <th className="px-3 py-3 font-bold">Patient</th>
                        <th className="px-3 py-3 font-bold">Specialist</th>
                        <th className="px-3 py-3 text-right font-bold">Amount</th>
                        <th className="px-3 py-3 font-bold">Gateway</th>
                        <th className="px-3 py-3 font-bold">Status</th>
                        <th className="px-5 py-3 font-bold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {payments.map((p) => (
                        <tr key={p._id} className="align-middle">
                          <td className="px-5 py-3.5">
                            <p className="break-all font-mono text-xs font-bold text-foreground">{p.transactionId}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">Ref {p.bookingRef}</p>
                          </td>
                          <td className="px-3 py-3.5 font-semibold text-foreground">{p.patientName || "—"}</td>
                          <td className="px-3 py-3.5 font-semibold text-foreground">{p.doctorName || "—"}</td>
                          <td className="px-3 py-3.5 text-right font-bold text-foreground">{formatBDT(p.amount)}</td>
                          <td className="px-3 py-3.5">
                            <Badge tone={p.gateway === "sslcommerz" ? "sky" : "neutral"}>{p.gateway === "sslcommerz" ? "SSLCommerz" : "Demo"}</Badge>
                            {p.cardBrand ? <p className="mt-1 text-[11px] text-muted-foreground">{p.cardBrand}</p> : null}
                          </td>
                          <td className="px-3 py-3.5">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="px-5 py-3.5 text-xs text-muted-foreground">
                            <span className="block font-semibold text-foreground">{formatShortDate(p.paidAt || p.createdAt)}</span>
                            {formatTime(new Date(p.paidAt || p.createdAt || Date.now()).toTimeString().slice(0, 5))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-border px-5 py-3.5 text-xs text-muted-foreground">
                  Showing <span className="font-bold text-foreground">{payments.length}</span> transaction{payments.length === 1 ? "" : "s"} (latest first, up to
                  200 per view)
                </div>
              </>
            )}
          </Card>
        </div>
      ) : null}

      {/* =============================== DEPARTMENTS =============================== */}
      {tab === "departments" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-foreground">Clinical departments</h2>
              <p className="text-xs text-muted-foreground">
                {departments.length} department{departments.length === 1 ? "" : "s"} · {departments.filter((d) => d.isActive).length} active. Renaming a
                department automatically updates its specialists.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => void loadDepartments()} loading={deptsLoading}>
                {!deptsLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null} Refresh
              </Button>
              <Button onClick={openCreateDepartment}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add department
              </Button>
            </div>
          </div>

          {deptsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-52 rounded-2xl" />
              ))}
            </div>
          ) : deptsError ? (
            <Alert tone="danger" title="Couldn't load departments">
              {deptsError}{" "}
              <button type="button" onClick={() => void loadDepartments()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : departments.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
              title="No departments yet"
              description="Create your first clinical department so specialists can be assigned and patients can browse by specialty."
              action={
                <Button onClick={openCreateDepartment}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add department
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {departments.map((dept) => {
                const accent = accentStyle(dept.accent);
                return (
                  <Card key={dept._id} className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className={cn("inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", accent.tile)}>
                        <DepartmentIcon name={dept.icon} className="h-6 w-6" />
                      </span>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Badge tone={dept.isActive ? "green" : "slate"}>{dept.isActive ? "Active" : "Inactive"}</Badge>
                        <Badge tone="neutral">Order {dept.order ?? 0}</Badge>
                      </div>
                    </div>
                    <h3 className="mt-3.5 text-base font-extrabold tracking-tight text-foreground">{dept.name}</h3>
                    <p className="text-xs font-semibold text-primary dark:text-accent">{dept.tagline || "—"}</p>
                    <p className="mt-2 line-clamp-3 flex-1 text-[13px] leading-relaxed text-muted-foreground">{dept.description || "No description added yet."}</p>
                    {dept.commonConditions?.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {dept.commonConditions.slice(0, 3).map((condition) => (
                          <span key={condition} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                            {condition}
                          </span>
                        ))}
                        {dept.commonConditions.length > 3 ? (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                            +{dept.commonConditions.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
                      <Button size="sm" variant="outline" onClick={() => openEditDepartment(dept)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setDeptDeleteTarget(dept)}>
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                      </Button>
                      <span className="ml-auto truncate text-[11px] font-medium text-muted-foreground">/{dept.slug}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* ================================= TICKETS ================================= */}
      {tab === "tickets" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-foreground">Support tickets</h2>
              <p className="text-xs text-muted-foreground">Messages submitted through the Contact page. Move tickets through open → in review → resolved.</p>
            </div>
            <Button variant="outline" onClick={() => void loadTickets()} loading={ticketsLoading}>
              {!ticketsLoading ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null} Refresh
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "open", "in-review", "resolved"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTicketStatusFilter(value)}
                aria-pressed={ticketStatusFilter === value}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97]",
                  ticketStatusFilter === value
                    ? "border-primary/40 bg-primary-soft text-primary dark:text-accent"
                    : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
                )}
              >
                {value === "all" ? "All tickets" : labelize(value)}
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none", ticketStatusFilter === value ? "bg-primary/15" : "bg-muted")}>
                  {ticketCounts[value]}
                </span>
              </button>
            ))}
          </div>

          {ticketsLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                    <Skeleton className="h-9 w-32 rounded-xl" />
                  </div>
                </Card>
              ))}
            </div>
          ) : ticketsError ? (
            <Alert tone="danger" title="Couldn't load support tickets">
              {ticketsError}{" "}
              <button type="button" onClick={() => void loadTickets()} className="cursor-pointer font-bold underline underline-offset-2">
                Try again
              </button>
            </Alert>
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
              title={ticketStatusFilter === "all" ? "No support tickets yet" : `No ${labelize(ticketStatusFilter).toLowerCase()} tickets`}
              description="When patients or visitors send a message through the Contact page, their ticket will appear here for follow-up."
            />
          ) : (
            <div className="space-y-3.5">
              {filteredTickets.map((ticket) => {
                const busy = ticketBusyId === ticket._id;
                return (
                  <Card key={ticket._id} className="p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-primary dark:text-accent">{ticket.ticketRef}</span>
                          <StatusBadge status={ticket.status} />
                          <span className="text-[11px] text-muted-foreground">Submitted {formatTimestamp(ticket.createdAt)}</span>
                        </div>
                        <h3 className="mt-1.5 text-base font-extrabold text-foreground">{ticket.subject}</h3>
                        <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                          {ticket.name} · <span className="break-all">{ticket.email}</span>
                        </p>
                        <p className="mt-3 whitespace-pre-line rounded-xl border border-border bg-muted/25 px-3.5 py-3 text-[13px] leading-relaxed text-foreground/90">
                          {ticket.message}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-2 lg:w-44">
                        <label htmlFor={`ticket-status-${ticket._id}`} className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                          Update status
                        </label>
                        <Select
                          id={`ticket-status-${ticket._id}`}
                          value={ticket.status}
                          onChange={(e) => void updateTicketStatus(ticket, e.target.value as "open" | "in-review" | "resolved")}
                          disabled={busy || ticketBusyId !== null}
                          className="h-10 text-xs font-semibold"
                        >
                          <option value="open">Open</option>
                          <option value="in-review">In Review</option>
                          <option value="resolved">Resolved</option>
                        </Select>
                        <a
                          href={`mailto:${ticket.email}?subject=${encodeURIComponent(`Re: [${ticket.ticketRef}] ${ticket.subject}`)}`}
                          className={buttonClass("outline", "sm", "w-full")}
                        >
                          Reply by email
                        </a>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* ============================ REJECT DOCTOR MODAL ============================ */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!rejecting) setRejectTarget(null);
        }}
        title="Reject specialist application?"
        description={rejectTarget ? `${rejectTarget.name} · ${rejectTarget.department} · BMDC ${rejectTarget.bmdcRegNo || "not provided"}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={rejecting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void submitRejectDoctor()} loading={rejecting}>
              {rejecting ? "Rejecting…" : "Reject application"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Alert tone="warning">
            The specialist will see your reason in their dashboard and can update their profile or documents to re-submit for verification.
          </Alert>
          <Field label="Reason for rejection" htmlFor="reject-reason" required hint="Be specific so the specialist knows exactly what to correct.">
            <Textarea
              id="reject-reason"
              rows={4}
              maxLength={500}
              placeholder="e.g. The uploaded BMDC licence document is unreadable. Please upload a clear scan showing your registration number."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              disabled={rejecting}
            />
          </Field>
        </div>
      </Modal>

      {/* ============================ DEPARTMENT MODAL ============================ */}
      <Modal
        open={deptModalOpen}
        onClose={() => {
          if (!deptSaving) setDeptModalOpen(false);
        }}
        title={deptEditing ? "Edit department" : "Add a new department"}
        description={deptEditing ? `Editing ${deptEditing.name}` : "Departments organise specialists and power the public specialty directory."}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeptModalOpen(false)} disabled={deptSaving}>
              Cancel
            </Button>
            <Button type="submit" form="department-form" loading={deptSaving}>
              {!deptSaving ? deptEditing ? <Pencil className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" /> : null}
              {deptSaving ? "Saving…" : deptEditing ? "Save changes" : "Create department"}
            </Button>
          </>
        }
      >
        <form id="department-form" onSubmit={submitDepartment} noValidate className="space-y-4">
          {deptFormError ? <Alert tone="danger">{deptFormError}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Department name" htmlFor="dept-name" required>
              <Input
                id="dept-name"
                placeholder="e.g. Cardiology"
                value={deptForm.name}
                onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Slug" htmlFor="dept-slug" hint="Lowercase letters, numbers and hyphens. Leave blank to auto-generate.">
              <Input
                id="dept-slug"
                placeholder="cardiology"
                value={deptForm.slug}
                onChange={(e) => setDeptForm((p) => ({ ...p, slug: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Tagline" htmlFor="dept-tagline" hint="Short public tagline shown on cards." className="sm:col-span-2">
              <Input
                id="dept-tagline"
                placeholder="Heart health, from prevention to advanced intervention"
                value={deptForm.tagline}
                onChange={(e) => setDeptForm((p) => ({ ...p, tagline: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Description" htmlFor="dept-description" className="sm:col-span-2">
              <Textarea
                id="dept-description"
                rows={3}
                placeholder="Describe the conditions treated and the care approach of this department."
                value={deptForm.description}
                onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Card icon" htmlFor="dept-icon">
              <Select id="dept-icon" value={deptForm.icon} onChange={(e) => setDeptForm((p) => ({ ...p, icon: e.target.value }))} disabled={deptSaving}>
                {DEPARTMENT_ICON_OPTIONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Accent colour" htmlFor="dept-accent">
              <Select id="dept-accent" value={deptForm.accent} onChange={(e) => setDeptForm((p) => ({ ...p, accent: e.target.value }))} disabled={deptSaving}>
                {Object.keys(ACCENT_STYLES).map((accent) => (
                  <option key={accent} value={accent}>
                    {labelize(accent)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Cover image URL (optional)" htmlFor="dept-image" hint="Public image shown on department sections." className="sm:col-span-2">
              <Input
                id="dept-image"
                type="url"
                placeholder="https://…"
                value={deptForm.image}
                onChange={(e) => setDeptForm((p) => ({ ...p, image: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Common conditions" htmlFor="dept-conditions" hint="Separate with commas." className="sm:col-span-2">
              <Input
                id="dept-conditions"
                placeholder="Hypertension, Angina, Heart failure, Arrhythmia"
                value={deptForm.commonConditions}
                onChange={(e) => setDeptForm((p) => ({ ...p, commonConditions: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <Field label="Display order" htmlFor="dept-order" hint="Lower numbers appear first.">
              <Input
                id="dept-order"
                type="number"
                min={0}
                max={999}
                value={deptForm.order}
                onChange={(e) => setDeptForm((p) => ({ ...p, order: e.target.value }))}
                disabled={deptSaving}
              />
            </Field>
            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3">
                <span>
                  <span className="block text-[13px] font-semibold text-foreground">Active</span>
                  <span className="block text-[11px] text-muted-foreground">Visible to patients and selectable by specialists</span>
                </span>
                <input
                  type="checkbox"
                  checked={deptForm.isActive}
                  onChange={(e) => setDeptForm((p) => ({ ...p, isActive: e.target.checked }))}
                  disabled={deptSaving}
                  className="h-4.5 w-4.5 cursor-pointer accent-teal-600"
                />
              </label>
            </div>
          </div>

          {deptForm.image ? (
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Cover preview</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={deptForm.image} alt="Department cover preview" className="mt-2 h-36 w-full rounded-xl object-cover" />
            </div>
          ) : null}
        </form>
      </Modal>

      {/* ========================= DELETE DEPARTMENT MODAL ========================= */}
      <Modal
        open={Boolean(deptDeleteTarget)}
        onClose={() => {
          if (!deptDeleting) setDeptDeleteTarget(null);
        }}
        title="Delete this department?"
        description={deptDeleteTarget ? `${deptDeleteTarget.name} · /${deptDeleteTarget.slug}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeptDeleteTarget(null)} disabled={deptDeleting}>
              Keep department
            </Button>
            <Button variant="danger" onClick={() => void submitDeleteDepartment()} loading={deptDeleting}>
              {deptDeleting ? "Deleting…" : "Delete department"}
            </Button>
          </>
        }
      >
        <Alert tone="warning">
          Departments with registered specialists cannot be deleted — deactivate them instead so existing profiles stay intact. This action cannot be undone.
        </Alert>
      </Modal>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <AdminDashboardContent />
    </RequireAuth>
  );
}
