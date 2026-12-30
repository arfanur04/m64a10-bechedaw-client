"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSellerAnalytics } from "@/features/analytics/hooks";
import { useMyListings } from "@/features/listings/hooks";
import { ListingDetailModal } from "@/components/dashboard/listing-detail-modal";
import type { Listing } from "@/features/shared/types";
import { fetchOrders } from "@/features/orders/api";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { OrderActions } from "@/components/dashboard/order-actions";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChartCard, MonthlyAreaChart, MonthlyBarChart, fillMonths } from "@/components/dashboard/charts";
import { ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatBDT } from "@/lib/format";

export default function SellerOverviewPage() {
  const [topStatus, setTopStatus] = useState("");
  const [viewing, setViewing] = useState<Listing | null>(null);
  const analytics = useSellerAnalytics(topStatus === "active" ? "active" : undefined);
  const { data: myListings } = useMyListings(1, 100);
  const fullById = new Map((myListings?.data ?? []).map((x) => [x._id, x]));
  const toShip = useQuery({
    queryKey: ["orders", "seller", "to-ship"],
    queryFn: () => fetchOrders("seller", { status: "confirmed", limit: 100, page: 1 }),
  });
  const recent = useQuery({
    queryKey: ["orders", "seller", "recent"],
    queryFn: () => fetchOrders("seller", { page: 1, limit: 5 }),
  });

  if (analytics.isLoading) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Seller account" />
        <SkeletonTable rows={6} />
      </div>
    );
  }
  if (analytics.isError) {
    return (
      <div>
        <PageTitle title="Overview" subtitle="Seller account" />
        <ErrorState message="Your seller stats could not be loaded." onRetry={() => void analytics.refetch()} />
      </div>
    );
  }

  const a = analytics.data!;
  const byStatus = (s: string) => a.listingsByStatus.find((r) => r.status === s)?.count ?? 0;
  const totalOrdersReceived = a.ordersByStatus.reduce((sum, r) => sum + r.count, 0);
  const deliveredOrders = a.ordersByStatus.find((r) => r.status === "delivered")?.count ?? 0;
  const monthlyRevenue = fillMonths(a.monthlyRevenue, (month) => ({ month, revenue: 0, count: 0 })).map((r) => ({ month: r.month, revenue: r.revenue ?? 0, count: r.count ?? 0 }));

  return (
    <div>
      <PageTitle title="Overview" subtitle="Seller account" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Active listings" value={String(byStatus("active"))} href="/dashboard/seller/listings?status=active" />
        <StatCard label="Pending" value={String(byStatus("pending"))} href="/dashboard/seller/listings?status=pending" />
        <StatCard label="Sold" value={String(byStatus("sold"))} href="/dashboard/seller/listings?status=sold" />
        <StatCard label="Orders" value={String(totalOrdersReceived)} hint={`${a.totalViews} total views`} href="/dashboard/seller/sales" />
        <StatCard label="Delivered" value={String(deliveredOrders)} href="/dashboard/seller/sales?status=delivered" />
        <StatCard label="Revenue" value={formatBDT(a.totalRevenue)} />
        <StatCard label="To ship" value={String(toShip.data?.meta.total ?? 0)} hint={`★ ${a.averageRating.toFixed(1)} average rating`} href="/dashboard/seller/sales?status=confirmed" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Monthly revenue">
          <MonthlyAreaChart data={monthlyRevenue} dataKey="revenue" label="Revenue" />
        </ChartCard>
        <ChartCard title="Monthly orders">
          <MonthlyBarChart data={monthlyRevenue} dataKey="count" label="Orders" />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Popular categories">
          {a.popularCategories.length ? (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={a.popularCategories} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dde3da" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} stroke="#3c4a73" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#3c4a73" allowDecimals={false} />
                  <Tooltip formatter={(v) => [v, "Listings"]} />
                  <Bar dataKey="count" name="Listings" fill="#0f7b6c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">No categories yet.</p>
          )}
        </ChartCard>

        <ChartCard title="Top listings by views">
          {a.topListings.length ? (
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line text-sm text-ink-soft">
                    <th scope="col" className="px-4 py-2 font-semibold">Title</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Price</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Views</th>
                    <th scope="col" className="px-4 py-2 font-semibold">
                      <select aria-label="Filter top listings by status" value={topStatus} onChange={(e) => setTopStatus(e.target.value)} className="cursor-pointer rounded-md bg-transparent py-0.5 pr-1 text-sm font-semibold outline-none hover:bg-paper">
                        <option value="">Status</option>
                        <option value="active">Active</option>
                      </select>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {a.topListings.map((l) => (
                    <tr key={l._id}>
                      <td className="max-w-[220px] px-4 py-2.5">
                        {l.status === "active" ? (
                          <Link href={`/listings/${l._id}`} className="font-medium break-words line-clamp-2 hover:text-pine" title={l.title}>{l.title}</Link>
                        ) : fullById.get(l._id) ? (
                          // The public page only serves active listings, so
                          // other titles open the detail view instead.
                          <button type="button" onClick={() => setViewing(fullById.get(l._id)!)} className="font-medium break-words line-clamp-2 hover:text-pine" title={l.title}>{l.title}</button>
                        ) : (
                          <span className="font-medium break-words line-clamp-2" title={l.title}>{l.title}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">{formatBDT(l.price)}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">{l.views}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap"><StatusBadge value={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">No listings yet.</p>
          )}
        </ChartCard>
      </div>

      <h2 className="mt-8 mb-4 font-heading text-xl font-semibold">Recent activity</h2>
      {recent.isLoading ? (
        <SkeletonTable rows={4} />
      ) : recent.data?.data.length ? (
        <OrdersTable orders={recent.data.data} viewer="seller" detailBase="/dashboard/seller/sales" renderActions={(o) => <OrderActions order={o} viewer="seller" detailBase="/dashboard/seller/sales" />} />
      ) : (
        <p className="rounded-2xl bg-white p-8 text-center text-ink-soft ring-1 ring-line">No sales yet. Create your first listing to get started.</p>
      )}
      {viewing ? <ListingDetailModal key={viewing._id} listing={viewing} onClose={() => setViewing(null)} /> : null}
    </div>
  );
}
