"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  { value: "confirmed", label: "Confirmed — to ship" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

function SellerSalesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);
  // Status filter lives in the URL (?status=) so overview-card links,
  // reloads and Back keep it; invalid values are ignored (unfiltered).
  const rawStatus = searchParams.get("status") ?? "";
  const status = STATUS_OPTIONS.some((o) => o.value === rawStatus) ? rawStatus : "";
  const [search, setSearch] = useState("");

  const updateStatus = (v: string) => {
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (v) params.set("status", v);
    else params.delete("status");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const { data, isLoading, isError, refetch } = useOrders("seller", page, 12, status || undefined);

  const orders = useMemo(() => {
    const rows = data?.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((o) => o._id.toLowerCase().includes(q) || shortOrderId(o._id).toLowerCase().includes(q) || o.listingSnapshot.title.toLowerCase().includes(q) || (typeof o.buyerId === "string" ? o.buyerId : `${o.buyerId._id} ${o.buyerId.name} ${o.buyerId.email ?? ""}`).toLowerCase().includes(q));
  }, [data, search]);

  return (
    <div>
      <PageTitle title="My sales" subtitle="Seller account" />
      <TableToolbar search={search} onSearch={(v) => { setSearch(v); setPage(1); }} filterLabel="Filter by status" filterValue={status} filterOptions={STATUS_OPTIONS} onFilter={updateStatus} />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Your sales could not be loaded." onRetry={() => void refetch()} />
      ) : !orders.length ? (
        <EmptyState title="No sales found" description="Sales matching this filter will appear here once buyers order your listings." />
      ) : (
        <>
          <OrdersTable orders={orders} viewer="seller" detailBase="/dashboard/seller/sales" renderActions={(o) => <OrderActions order={o} viewer="seller" detailBase="/dashboard/seller/sales" />} />
          {data ? <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} /> : null}
        </>
      )}
    </div>
  );
}

export default function SellerSalesPage() {
  return (
    <Suspense>
      <SellerSalesContent />
    </Suspense>
  );
}
