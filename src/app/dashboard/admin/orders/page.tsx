"use client";

import { Fragment, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "@heroui/react";
import { useAdminOrderDetail, useAdminOrders } from "@/features/admin/hooks";
import type { Order, SellerSummary } from "@/features/shared/types";
import { refundAdminOrder } from "@/features/admin/api";
import { fetchReceipt } from "@/features/orders/api";
import { TableToolbar } from "@/components/dashboard/table-toolbar";
import { OrderDetailModal } from "@/components/dashboard/order-detail-modal";
import { EmptyState, ErrorState, PageTitle, SkeletonTable } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppButton } from "@/components/ui/button";
import { downloadReceiptPdf } from "@/lib/receipt";
import { apiErrorMessage } from "@/lib/errors";
import { formatBDT, formatDate, shortOrderId } from "@/lib/format";
import { inputClass } from "@/components/ui/field";

function partyLabel(party: SellerSummary | string): string {
  return typeof party === "string" ? `#${party.slice(-8)}` : `${party.name}${party.email ? ` (${party.email})` : ""}`;
}

function shippingText(order: Pick<Order, "shippingAddress">): string {
  const a = order.shippingAddress;
  if (typeof a === "string") return a;
  if (a && typeof a === "object") {
    const rec = a as Record<string, unknown>;
    return [rec.name, rec.phone, rec.address, rec.city, rec.notes].filter(Boolean).join(", ");
  }
  return "—";
}

function AdminOrdersContent() {
  const queryClient = useQueryClient();
  // Notification deep-link: ?orderId= filters to that order and expands it.
  const orderIdParam = useSearchParams().get("orderId") ?? "";
  const [search, setSearch] = useState(orderIdParam);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(orderIdParam || null);
  const [viewingOrder, setViewingOrder] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useAdminOrders({
    search: search || undefined,
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    limit: 12,
  });
  const { data: detail } = useAdminOrderDetail(expanded);
  const shown = detail && expanded === detail._id ? detail : null;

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

  const rows = data?.data ?? [];

  return (
    <div>
      <PageTitle title="Orders" subtitle="Admin account" />
      <TableToolbar
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search order ID, item title, buyer or seller"
        filterLabel="Filter by status"
        filterValue={status}
        filterOptions={[
          { value: "", label: "Status — All" },
          { value: "pending", label: "Pending" },
          { value: "confirmed", label: "Confirmed" },
          { value: "shipped", label: "Shipped" },
          { value: "delivered", label: "Delivered" },
          { value: "cancelled", label: "Cancelled" },
          { value: "refunded", label: "Refunded" },
        ]}
        onFilter={(v) => { setStatus(v); setPage(1); }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="block">
            <span className="sr-only">Filter by payment status</span>
            <select
              value={paymentStatus}
              onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}
              className={inputClass}
              aria-label="Filter by payment status"
            >
              <option value="">Payment — All</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
          <label className="block">
            <span className="sr-only">From date</span>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className={inputClass} aria-label="From date" />
          </label>
          <label className="block">
            <span className="sr-only">To date</span>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className={inputClass} aria-label="To date" />
          </label>
        </div>
      </TableToolbar>
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : isError ? (
        <ErrorState message="Orders could not be loaded." onRetry={() => void refetch()} />
      ) : !rows.length ? (
        <EmptyState title="No orders found" description="Orders matching this filter will appear here." />
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
            <table className="w-full min-w-[860px] table-fixed text-left text-[15px]">
              <colgroup>
                <col className="w-[12%]" />
                <col className="w-[28%]" />
                <col className="w-[10%]" />
                <col className="w-[12%]" />
                <col className="w-[11%]" />
                <col className="w-[14%]" />
                <col className="w-[13%]" />
              </colgroup>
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
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button type="button" onClick={() => setViewingOrder(o._id)} className="font-medium text-pine hover:underline" aria-label={`View order ${shortOrderId(o._id)}`}>{shortOrderId(o._id)}</button>
                        <span className="block text-xs font-normal text-ink-soft">{formatDate(o.createdAt)}</span>
                      </td>
                      <td className="max-w-[260px] px-4 py-3">
                        <span className="[overflow-wrap:anywhere] line-clamp-2" title={o.listingSnapshot.title}>{o.listingSnapshot.title}</span>
                        {typeof o.buyerId !== "string" && o.buyerId.email ? (
                          <span className="block truncate text-sm text-ink-soft" title={o.buyerId.email}>{o.buyerId.email}</span>
                        ) : (
                          <span className="block text-sm text-ink-soft">Buyer {typeof o.buyerId === "string" ? o.buyerId.slice(-8) : o.buyerId.name}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatBDT(o.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge value={o.paymentStatus} /></td>
                      <td className="px-4 py-3"><StatusBadge value={o.status} /></td>
                      <td className="px-4 py-3">{o.refundRequested ? <StatusBadge value="rejected" label="Refund requested" /> : "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex flex-wrap gap-2">
                          <button type="button" onClick={(e) => { const opening = expanded !== o._id; setExpanded(opening ? o._id : null); if (opening) e.currentTarget.closest<HTMLElement>(".overflow-x-auto")?.scrollTo({ left: 0 }); }} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-paper">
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
                          {shown ? (
                            <div className="grid max-w-[min(100%,calc(100vw-4rem))] grid-cols-1 gap-3 text-sm sm:grid-cols-3 sm:max-w-[min(100%,calc(100vw-5rem))] lg:max-w-[min(100%,calc(100vw-21.25rem))]">
                              <p className="min-w-0 break-words"><span className="font-semibold">Buyer:</span> {partyLabel(shown.buyerId)}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Seller:</span> {partyLabel(shown.sellerId)}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Placed:</span> {formatDate(shown.createdAt)}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Item:</span> {shown.listingSnapshot.title} ({formatBDT(shown.listingSnapshot.price)}){shown.listingSnapshot.condition ? ` · ${shown.listingSnapshot.condition}` : ""}{shown.listingSnapshot.location ? ` · ${shown.listingSnapshot.location}` : ""}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Amount:</span> {formatBDT(shown.amount)}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Payment:</span> {shown.paymentStatus}{shown.payment ? ` · ${shown.payment.method} · ${shown.payment.transactionId}` : ""}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Shipping:</span> {shippingText(shown)}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Refund:</span> {shown.refundRequested ? (shown.refundReason ?? "Requested") : "—"}</p>
                              <p className="min-w-0 break-words"><span className="font-semibold">Timeline:</span> {shown.statusHistory.map((h) => `${h.status} (${formatDate(h.changedAt)})`).join(" → ") || shown.status}</p>
                            </div>
                          ) : (
                            <p className="text-sm text-ink-soft">Loading order details…</p>
                          )}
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
      {viewingOrder ? <OrderDetailModal key={viewingOrder} orderId={viewingOrder} onClose={() => setViewingOrder(null)} /> : null}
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

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <AdminOrdersContent />
    </Suspense>
  );
}
