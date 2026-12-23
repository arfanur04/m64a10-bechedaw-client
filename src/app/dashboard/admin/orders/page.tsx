"use client";

import { Fragment, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminOrders } from "@/features/admin/hooks";
import { refundAdminOrder } from "@/features/admin/api";
import { fetchReceipt } from "@/features/orders/api";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { downloadReceiptPdf } from "@/lib/receipt";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT, formatDate, shortOrderId } from "@/lib/format";

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useAdminOrders({ status: status || undefined, page, limit: 12 });

  const refundMutation = useMutation({
    mutationFn: (id: string) => refundAdminOrder(id),
    onSuccess: () => {
      toast.success("Refund processed via Stripe");
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
    onError: (e) => toast.danger("Refund failed", { description: apiErrorMessage(e) }),
  });

  const onReceipt = async (id: string) => {
    try {
      await downloadReceiptPdf(await fetchReceipt(id));
    } catch (e) {
      toast.danger("Could not download receipt", { description: apiErrorMessage(e) });
    }
  };

  const rows = (data?.data ?? []).filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return o._id.toLowerCase().includes(q) || shortOrderId(o._id).toLowerCase().includes(q) || o.listingSnapshot.title.toLowerCase().includes(q);
  });

  return (
    <div>
      <PageTitle title="Orders" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={setSearch}
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Status and date — All" },
          { value: "pending", label: "Pending" },
          { value: "confirmed", label: "Confirmed" },
          { value: "shipped", label: "Shipped" },
          { value: "delivered", label: "Delivered" },
          { value: "cancelled", label: "Cancelled" },
          { value: "refunded", label: "Refunded" },
        ]}
        onFilter={(v) => { setStatus(v); setPage(1); }}
      />
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Orders could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No orders found" description="Orders matching this filter will appear here." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[860px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-sm text-ink-soft">
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Item / Buyer</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Request</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((o) => (
                  <Fragment key={o._id}>
                    <tr>
                      <td className="px-4 py-3 whitespace-nowrap font-medium">{shortOrderId(o._id)}<span className="block text-xs font-normal text-ink-soft">{formatDate(o.createdAt)}</span></td>
                      <td className="px-4 py-3">{o.listingSnapshot.title}<span className="block text-sm text-ink-soft">Buyer {o.buyerId.slice(-8)}</span></td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatBDT(o.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge value={o.paymentStatus} /></td>
                      <td className="px-4 py-3"><StatusBadge value={o.status} /></td>
                      <td className="px-4 py-3">{o.refundRequested ? <StatusBadge value="rejected" label="Refund requested" /> : "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => setExpanded(expanded === o._id ? null : o._id)} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-paper">
                            {expanded === o._id ? "Hide" : "View"}
                          </button>
                          {o.paymentStatus === "paid" ? (
                            <button type="button" onClick={() => setRefundTarget(o._id)} className="inline-flex h-8 items-center rounded-lg bg-rosewood px-3 text-sm font-semibold text-white hover:bg-rosewood/90">
                              Refund
                            </button>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                    {expanded === o._id ? (
                      <tr className="bg-paper">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid gap-3 sm:grid-cols-3 text-sm">
                            <p><span className="font-semibold">Seller:</span> {o.sellerId.slice(-8)}</p>
                            <p><span className="font-semibold">Item:</span> {o.listingSnapshot.title} ({formatBDT(o.listingSnapshot.price)})</p>
                            <p><span className="font-semibold">History:</span> {o.statusHistory.map((h) => h.status).join(" → ") || "pending"}</p>
                          </div>
                          <AppButton size="sm" variant="secondary" className="mt-3" onPress={() => void onReceipt(o._id)}>
                            <Download className="mr-1.5 h-4 w-4" aria-hidden /> Download receipt
                          </AppButton>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          {data ? <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={setPage} /> : null}
        </>
      )}
      <ConfirmDialog
        isOpen={Boolean(refundTarget)}
        title="Refund this order?"
        description="The payment will be refunded through Stripe and the order marked refunded."
        confirmLabel="Refund via Stripe"
        danger
        isPending={refundMutation.isPending}
        onClose={() => setRefundTarget(null)}
        onConfirm={() => { if (refundTarget) refundMutation.mutate(refundTarget); setRefundTarget(null); }}
      />
    </div>
  );
}
