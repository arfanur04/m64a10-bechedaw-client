"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useBuyerAnalytics } from "@/features/analytics/hooks";
import { fetchOrders } from "@/features/orders/api";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { OrderActions } from "@/components/dashboard/order-actions";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChartCard, MonthlyBarChart, fillMonths } from "@/components/dashboard/charts";
import { ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { formatBDT } from "@/lib/format";

export default function BuyerOverviewPage() {
  const analytics = useBuyerAnalytics();
  const recent = useQuery({
    queryKey: ["orders", "buyer", "recent"],
    queryFn: () => fetchOrders("buyer", { page: 1, limit: 5 }),
  });
  const spending = useQuery({
    queryKey: ["orders", "buyer", "spending"],
    queryFn: () => fetchOrders("buyer", { page: 1, limit: 100 }),
  });

  if (analytics.isLoading) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Buyer account" />
        <SkeletonTable rows={6} />
      </div>
    );
  }
  if (analytics.isError) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Buyer account" />
        <ErrorState message="Your dashboard stats could not be loaded." onRetry={() => void analytics.refetch()} />
      </div>
    );
  }

  const a = analytics.data!;
  const totalOrders = a.ordersByStatus.reduce((s, r) => s + r.count, 0);
  const monthlyOrders = fillMonths(a.monthlyOrders, (month) => ({ month, count: 0 })).map((r) => ({ month: r.month, count: r.count ?? 0 }));

  const byMonth = new Map<string, number>();
  for (const o of spending.data?.data ?? []) {
    if (o.paymentStatus !== "paid") continue;
    const month = o.createdAt.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + o.amount);
  }
  const monthlySpending = fillMonths(
    Array.from(byMonth.entries()).map(([month, revenue]) => ({ month, revenue })),
    (month) => ({ month, revenue: 0 }),
  ).map((r) => ({ month: r.month, revenue: r.revenue ?? 0 }));

  return (
    <div>
      <PageTitle title="Overview" subtitle="Buyer account" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total orders" value={String(totalOrders)} />
        <StatCard label="Amount spent" value={formatBDT(a.totalSpent)} />
        <Link href="/dashboard/user/wishlist" className="block transition hover:[&_div]:ring-marigold" aria-label="View my wishlist">
          <StatCard label="Wishlist" value={String(a.wishlistCount)} />
        </Link>
        <StatCard label="Reviews given" value={String(a.reviewsGiven)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Monthly orders">
          <MonthlyBarChart data={monthlyOrders} dataKey="count" label="Orders" />
        </ChartCard>
        <ChartCard title="Monthly spending">
          <MonthlyBarChart data={monthlySpending} dataKey="revenue" label="Spent" money />
        </ChartCard>
      </div>

      <h2 className="mt-8 mb-4 font-heading text-xl font-semibold">Recent activity</h2>
      {recent.isLoading ? (
        <SkeletonTable rows={4} />
      ) : recent.isError ? (
        <ErrorState message="Recent orders could not be loaded." onRetry={() => void recent.refetch()} />
      ) : recent.data?.data.length ? (
        <OrdersTable
          orders={recent.data.data}
          viewer="buyer"
          detailBase="/dashboard/user/orders"
          renderActions={(o) => <OrderActions order={o} viewer="buyer" />}
        />
      ) : (
        <p className="rounded-2xl bg-white p-8 text-center text-ink-soft ring-1 ring-line">No orders yet. Browse listings to find your first pre-owned treasure.</p>
      )}
    </div>
  );
}
