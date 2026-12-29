"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAdminAnalytics } from "@/features/analytics/hooks";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChartCard, MonthlyAreaChart, fillMonths } from "@/components/dashboard/charts";
import { ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { formatBDT } from "@/lib/format";

export default function AdminOverviewPage() {
  const { data: a, isLoading, isError, refetch } = useAdminAnalytics();

  if (isLoading) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Admin account" />
        <SkeletonTable rows={6} />
      </div>
    );
  }
  if (isError || !a) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Admin account" />
        <ErrorState message="Admin stats could not be loaded." onRetry={() => void refetch()} />
      </div>
    );
  }

  const sum = (rows: Array<{ count: number }>) => rows.reduce((s, r) => s + r.count, 0);
  const sellers = a.usersByRole.find((r) => r.role === "seller")?.count ?? 0;
  const pendingApps = a.applicationsByStatus.find((r) => r.status === "pending")?.count ?? 0;
  const approvedApps = a.applicationsByStatus.find((r) => r.status === "approved")?.count ?? 0;
  const rejectedApps = a.applicationsByStatus.find((r) => r.status === "rejected")?.count ?? 0;
  const approvalRate = approvedApps + rejectedApps > 0 ? Math.round((approvedApps / (approvedApps + rejectedApps)) * 100) : 0;

  const months = new Map<string, { month: string; listings: number; orders: number }>();
  for (const r of a.monthlyListings) months.set(r.month, { month: r.month, listings: r.count ?? 0, orders: 0 });
  for (const r of a.monthlyOrders) {
    const existing = months.get(r.month) ?? { month: r.month, listings: 0, orders: 0 };
    existing.orders = r.count ?? 0;
    months.set(r.month, existing);
  }
  const monthly = fillMonths(Array.from(months.values()).sort((x, y) => x.month.localeCompare(y.month)), (month) => ({ month, listings: 0, orders: 0 }));
  const monthlyRevenue = fillMonths(a.monthlyRevenue, (month) => ({ month, revenue: 0 })).map((r) => ({ month: r.month, revenue: r.revenue ?? 0 }));

  return (
    <div>
      <PageTitle title="Overview" subtitle="Admin account" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Users" value={a.totalUsers.toLocaleString()} href="/dashboard/admin/users" />
        <StatCard label="Sellers" value={String(sellers)} href="/dashboard/admin/users?role=seller" />
        <StatCard label="Listings" value={String(sum(a.listingsByStatus))} href="/dashboard/admin/listings" />
        <StatCard label="Orders" value={String(sum(a.ordersByStatus))} href="/dashboard/admin/orders" />
        <StatCard label="Revenue" value={formatBDT(a.totalRevenue)} />
        <StatCard label="Applications" value={String(pendingApps)} hint="pending review" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Monthly listings and orders">
          {monthly.length ? (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dde3da" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#3c4a73" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#3c4a73" allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="listings" name="Listings" fill="#f5b700" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="orders" name="Orders" fill="#0f7b6c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">No activity yet.</p>
          )}
        </ChartCard>
        <ChartCard title="Monthly revenue">
          <MonthlyAreaChart data={monthlyRevenue} dataKey="revenue" label="Revenue" />
        </ChartCard>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-line" aria-labelledby="top-categories-admin">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 id="top-categories-admin" className="font-heading text-lg font-semibold">Top categories</h2>
          <p className="text-sm text-ink-soft">Seller approval rate: <span className="font-bold text-pine">{approvalRate}%</span></p>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="py-2 font-semibold">Category</th>
                <th scope="col" className="py-2 font-semibold">Listings</th>
                <th scope="col" className="py-2 font-semibold">Views</th>
                <th scope="col" className="py-2 font-semibold">Orders by status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {a.popularCategories.map((c, i) => (
                <tr key={i}>
                  <td className="py-2.5 font-medium">{c.category ?? "Uncategorised"}</td>
                  <td className="py-2.5">{c.listings}</td>
                  <td className="py-2.5">{c.views}</td>
                  <td className="py-2.5 text-ink-soft">
                    {c.ordersByStatus.map((s) => `${s.status}: ${s.count}`).join(" · ") || "No orders"}
                  </td>
                </tr>
              ))}
              {!a.popularCategories.length ? (
                <tr><td colSpan={4} className="py-6 text-center text-ink-soft">No categories yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
