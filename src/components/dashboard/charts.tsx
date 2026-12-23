"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBDT } from "@/lib/utils";

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--card)",
  color: "var(--card-foreground)",
  fontSize: 12,
  fontWeight: 600,
  boxShadow: "0 12px 32px -14px rgba(11, 36, 34, 0.3)",
};

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 };
const GRID_STROKE = "var(--border)";
export const CHART_COLORS = ["#0d9488", "#0ea5e9", "#8b5cf6", "#f59e0b", "#f43f5e", "#10b981", "#64748b", "#ec4899"];

function compactTaka(value: number): string {
  if (value >= 100000) return `৳${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  if (value >= 1000) return `৳${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return `৳${value}`;
}

/* ------------------------- Revenue over time (area) ------------------------ */
export function RevenueAreaChart({
  data,
  seriesName = "Revenue",
}: {
  data: { label: string; revenue: number }[];
  seriesName?: string;
}) {
  return (
    <div className="h-68 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="caresyncRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d9488" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#0d9488" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={14} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={52} tickFormatter={(value) => compactTaka(Number(value))} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: "var(--foreground)", fontWeight: 700, marginBottom: 2 }}
            formatter={(value) => [formatBDT(Number(value)), seriesName]}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name={seriesName}
            stroke="#0d9488"
            strokeWidth={2.5}
            fill="url(#caresyncRevenueFill)"
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#ffffff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* --------------------- Volume bars (total + completed) -------------------- */
export function VolumeBarChart({
  data,
  showCompleted = true,
}: {
  data: { label: string; total: number; completed?: number }[];
  showCompleted?: boolean;
}) {
  return (
    <div className="h-68 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={10} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: "var(--foreground)", fontWeight: 700, marginBottom: 2 }}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          />
          <Legend wrapperStyle={{ fontSize: 12, fontWeight: 600, paddingTop: 6 }} iconType="circle" iconSize={9} />
          <Bar dataKey="total" name="Appointments" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={34} />
          {showCompleted ? <Bar dataKey="completed" name="Completed" fill="#5eead4" radius={[6, 6, 0, 0]} maxBarSize={34} /> : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* --------------------------- Status donut chart --------------------------- */
const STATUS_COLOR_MAP: Record<string, string> = {
  Pending: "#f59e0b",
  Confirmed: "#0ea5e9",
  "In Progress": "#8b5cf6",
  Completed: "#10b981",
  Cancelled: "#f43f5e",
};

export function StatusDonutChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (!total) {
    return (
      <div className="flex h-56 flex-col items-center justify-center gap-1 text-center">
        <p className="text-sm font-bold text-foreground">No appointment data yet</p>
        <p className="text-xs text-muted-foreground">Status breakdown will appear once bookings start coming in.</p>
      </div>
    );
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={54} outerRadius={84} paddingAngle={3} strokeWidth={2} stroke="var(--card)">
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={STATUS_COLOR_MAP[entry.name] || CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${Number(value)} appointment${Number(value) === 1 ? "" : "s"}`, ""]} />
          <Legend wrapperStyle={{ fontSize: 11.5, fontWeight: 600 }} iconType="circle" iconSize={9} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------- Horizontal bar (top specialties etc.) ---------------- */
export function TopSpecialtiesChart({ data }: { data: { department: string; appointments: number; revenue: number }[] }) {
  if (!data.length) {
    return (
      <div className="flex h-60 flex-col items-center justify-center gap-1 text-center">
        <p className="text-sm font-bold text-foreground">No specialty data yet</p>
        <p className="text-xs text-muted-foreground">Completed and active bookings will be summarised here.</p>
      </div>
    );
  }
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="department" tick={{ ...AXIS_TICK, fontSize: 11.5 }} tickLine={false} axisLine={false} width={112} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            formatter={(value, name) => (name === "revenue" ? [formatBDT(Number(value)), "Revenue"] : [Number(value), "Appointments"])}
          />
          <Bar dataKey="appointments" name="appointments" radius={[0, 7, 7, 0]} maxBarSize={22}>
            {data.map((entry, index) => (
              <Cell key={entry.department} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------- Weekly trend (simple bars) ---------------------- */
export function WeeklyBarsChart({ data }: { data: { date: string; appointments: number; revenue: number }[] }) {
  const shaped = data.map((d) => ({ label: d.date.slice(5), appointments: d.appointments, revenue: d.revenue }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={shaped} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke={GRID_STROKE} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={8} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            formatter={(value, name) => (name === "revenue" ? [formatBDT(Number(value)), "Revenue"] : [Number(value), "Appointments"])}
          />
          <Bar dataKey="appointments" name="appointments" fill="#14b8a6" radius={[6, 6, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
