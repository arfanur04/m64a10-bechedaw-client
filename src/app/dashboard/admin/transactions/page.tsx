"use client";

import { useState } from "react";
import { useTransactions } from "@/features/admin/hooks";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatBDT, formatDate, shortOrderId } from "@/lib/format";

export default function AdminTransactionsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useTransactions({ status: status || undefined, page, limit: 12 });

  const rows = (data?.data ?? []).filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.transactionId.toLowerCase().includes(q) || String(p.orderId).toLowerCase().includes(q) || shortOrderId(String(p.orderId)).toLowerCase().includes(q);
  });

  return (
    <div>
      <PageTitle title="Transactions" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={setSearch}
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Filter by status — All" },
          { value: "pending", label: "Pending" },
          { value: "paid", label: "Paid" },
          { value: "failed", label: "Failed" },
          { value: "refunded", label: "Refunded" },
        ]}
        onFilter={(v) => { setStatus(v); setPage(1); }}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Transactions could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No transactions found" description="Payments matching this filter will appear here." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[860px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Transaction</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Method</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-medium">{p.transactionId.slice(0, 14)}…</td>
                    <td className="px-4 py-3">{shortOrderId(String(p.orderId))}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatBDT(p.amount)}</td>
                    <td className="px-4 py-3 capitalize">{p.method}</td>
                    <td className="px-4 py-3"><StatusBadge value={p.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data ? <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} /> : null}
        </>
      )}
    </div>
  );
}
