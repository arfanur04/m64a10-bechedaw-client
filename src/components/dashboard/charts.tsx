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
import { formatBDT } from "@/lib/format";

export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl bg-white p-5 ring-1 ring-line" aria-label={title}>
      <h2 className="mb-4 font-heading text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function MonthlyBarChart({ data, dataKey, label, money = false }: { data: Array<Record<string, string | number>>; dataKey: string; label: string; money?: boolean }) {
  if (!data.length) return <p className="py-8 text-center text-sm text-ink-soft">No data yet — trends appear after your first orders.</p>;
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#dde3da" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#3c4a73" />
          <YAxis tick={{ fontSize: 12 }} stroke="#3c4a73" tickFormatter={(v: number) => (money ? `৳${v}` : String(v))} width={56} />
          <Tooltip formatter={(value) => [money ? formatBDT(Number(value)) : value, label]} />
          <Bar dataKey={dataKey} name={label} fill="#f5b700" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyAreaChart({ data, dataKey, label }: { data: Array<Record<string, string | number>>; dataKey: string; label: string }) {
  if (!data.length) return <p className="py-8 text-center text-sm text-ink-soft">No data yet.</p>;
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#dde3da" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#3c4a73" />
          <YAxis tick={{ fontSize: 12 }} stroke="#3c4a73" tickFormatter={(v: number) => `৳${v}`} width={64} />
          <Tooltip formatter={(value) => [formatBDT(Number(value)), label]} />
          <Area type="monotone" dataKey={dataKey} name={label} stroke="#0f7b6c" fill="#0f7b6c" fillOpacity={0.18} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const PIE_COLORS = ["#f5b700", "#0f7b6c", "#1d2b53", "#b93348", "#3c4a73"];

export function StatusPieChart({ data, label }: { data: Array<{ name: string; value: number }>; label: string }) {
  const rows = data.filter((d) => d.value > 0);
  if (!rows.length) return <p className="py-8 text-center text-sm text-ink-soft">No data yet.</p>;
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
            {rows.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => [value, label]} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Fill every month between the first and last point so charts look continuous. */
export function fillMonths<T extends { month: string }>(rows: T[], make: (month: string) => T): T[] {
  if (rows.length < 2) return rows;
  const sorted = [...rows].sort((a, b) => a.month.localeCompare(b.month));
  const byMonth = new Map(sorted.map((r) => [r.month, r]));
  const out: T[] = [];
  const start = new Date(`${sorted[0].month}-01T00:00:00`);
  const end = new Date(`${sorted[sorted.length - 1].month}-01T00:00:00`);
  for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push(byMonth.get(key) ?? make(key));
  }
  return out;
}
