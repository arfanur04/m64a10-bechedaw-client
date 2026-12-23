"use client";

import { useMemo, useState } from "react";
import { useOrders } from "@/features/orders/hooks";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { OrderActions } from "@/components/dashboard/order-actions";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { shortOrderId } from "@/lib/format";

const STATUS_OPTIONS = [
  { value: "", label: "Filter by status — All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

export default function BuyerOrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useOrders("buyer", page, 12, status || undefined);

  const orders = useMemo(() => {
    const rows = data?.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (o) =>
        o._id.toLowerCase().includes(q) ||
        shortOrderId(o._id).toLowerCase().includes(q) ||
        o.listingSnapshot.title.toLowerCase().includes(q) ||
        o.sellerId.toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <div>
      <PageTitle title="My orders" subtitle="Buyer account" />
      <TableToolbar
        search={search}
        onSearch={(v) => setSearch(v)}
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={STATUS_OPTIONS}
        onFilter={(v) => { setStatus(v); setPage(1); }}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Your orders could not be loaded." onRetry={() => void refetch()} />
      ) : !orders.length ? (
        <EmptyState title="No orders found" description="Orders matching this filter will appear here." />
      ) : (
        <>
          <OrdersTable orders={orders} viewer="buyer" detailBase="/dashboard/user/orders" renderActions={(o) => <OrderActions order={o} viewer="buyer" />} />
          {data ? <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} /> : null}
        </>
      )}
    </div>
  );
}
