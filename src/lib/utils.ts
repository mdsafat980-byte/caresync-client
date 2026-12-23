import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats a number as Bangladeshi Taka, e.g. 2000 -> ৳2,000 */
export function formatBDT(amount: number | null | undefined): string {
  const value = Number(amount || 0);
  return `৳${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  "in-progress": "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
  failed: "Failed",
  available: "Available",
  booked: "Booked",
  blocked: "Blocked",
  approved: "Approved",
  rejected: "Rejected",
  open: "Open",
  "in-review": "In Review",
  resolved: "Resolved",
};

export function labelize(value?: string | null): string {
  if (!value) return "—";
  return STATUS_LABEL[value] || value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, " ");
}

/** Converts "17:30" -> "5:30 PM" */
export function formatTime(time?: string | null): string {
  if (!time) return "";
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return time;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Parses a "YYYY-MM-DD" date key at UTC midnight (timezone-safe for calendar dates). */
export function parseDateKey(dateKey?: string | null): Date | null {
  if (!dateKey) return null;
  const d = new Date(`${String(dateKey).slice(0, 10)}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateKey(
  dateKey?: string | null,
  options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" }
): string {
  const d = parseDateKey(dateKey);
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(d);
}

/** "Today", "Tomorrow", or "Wed, 25 Dec" relative to local calendar date */
export function relativeDateLabel(dateKey?: string | null): string {
  const d = parseDateKey(dateKey);
  if (!d) return "—";
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((d.getTime() - todayUtc) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(d);
}

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTimestamp(value?: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
}

export function formatShortDate(value?: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function initials(name?: string | null): string {
  if (!name) return "?";
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function firstName(name?: string | null): string {
  if (!name) return "there";
  return name.replace(/^Dr\.?\s+/i, "").split(" ")[0] || name;
}

export function titleForRole(role?: string | null): string {
  if (role === "admin") return "Admin";
  if (role === "operator") return "Specialist";
  return "Patient";
}

export function dashboardPath(role?: string | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/patient";
}

export function truncate(text: string | undefined | null, max = 120): string {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Splits comma-separated input into a cleaned string array. */
export function parseListInput(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getQueryParam(key: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(key);
}
