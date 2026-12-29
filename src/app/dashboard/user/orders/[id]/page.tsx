"use client";

import { use, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Download, Package, Pencil, Star } from "lucide-react";
import { toast } from "@heroui/react";
import { useOrder } from "@/features/orders/hooks";
import { fetchReceipt } from "@/features/orders/api";
import { useMe } from "@/features/users/hooks";
import { useSellerReviews } from "@/features/reviews/hooks";
import { OrderActions } from "@/components/dashboard/order-actions";
import { ReviewForm } from "@/components/dashboard/review-form";
import { EditReviewModal } from "@/components/dashboard/edit-review-modal";
import { ErrorState, PageTitle } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";
import { StatusBadge } from "@/components/ui/status-badge";
import { downloadReceiptPdf } from "@/lib/receipt";
import { conditionLabel, formatBDT, formatDate, shortOrderId } from "@/lib/format";
import { cn } from "@/lib/cn";
import { needsUnoptimized } from "@/lib/image-utils";

function shippingText(order: { shippingAddress: unknown }): string {
  const a = order.shippingAddress;
  if (typeof a === "string") return a;
  if (a && typeof a === "object") {
    const rec = a as Record<string, unknown>;
    return [rec.name, rec.phone, rec.address, rec.city, rec.notes].filter(Boolean).join(", ");
  }
  return "—";
}

export default function BuyerOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const { data: me } = useMe();
  const sellerReviews = useSellerReviews(order?.sellerId ?? "");
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [editingReview, setEditingReview] = useState(false);

  if (isLoading) {
    return (
      <div>
        <PageTitle title="Order" subtitle="Buyer account" />
        <div className="h-80 animate-pulse rounded-2xl bg-white ring-1 ring-line" />
      </div>
    );
  }
  if (isError || !order) {
    return (
      <div>
        <PageTitle title="Order" subtitle="Buyer account" />
        <ErrorState title="Order not found" message="This order could not be loaded." onRetry={() => void refetch()} />
      </div>
    );
  }

  const historyStatuses = new Set(order.statusHistory.map((h) => h.status));
  const steps = [
    { label: "Order placed", done: true, at: order.createdAt },
    { label: "Payment verified", done: order.paymentStatus === "paid" || historyStatuses.has("confirmed"), at: order.statusHistory.find((h) => h.status === "confirmed")?.changedAt },
    { label: "Shipped", done: historyStatuses.has("shipped") || ["delivered"].includes(order.status), at: order.statusHistory.find((h) => h.status === "shipped")?.changedAt },
    { label: "Delivered", done: order.status === "delivered", at: order.statusHistory.find((h) => h.status === "delivered")?.changedAt },
  ];

  const myReview = (sellerReviews.data?.data ?? []).find((r) => {
    const reviewerId = typeof r.reviewerId === "string" ? r.reviewerId : r.reviewerId._id;
    return reviewerId === me?._id && r.orderId === order._id;
  });
  const reviewEdited = Boolean(myReview && myReview.updatedAt && myReview.updatedAt !== myReview.createdAt);

  const onDownloadReceipt = async () => {
    setReceiptBusy(true);
    try {
      const receipt = await fetchReceipt(order._id);
      await downloadReceiptPdf(receipt);
      toast.success("Receipt downloaded");
    } catch (e) {
      toast.danger("Could not download receipt", { description: e instanceof Error ? e.message : undefined });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } finally {
      setReceiptBusy(false);
    }
  };

  return (
    <div>
      <PageTitle title={`Order ${shortOrderId(order._id)}`} subtitle="Buyer account" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl bg-white p-6 ring-1 ring-line">
            <div className="flex flex-wrap gap-5">
              <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded-xl bg-paper">
                {order.listingSnapshot.image ? (
                  <Image src={order.listingSnapshot.image} alt={order.listingSnapshot.title} fill unoptimized={needsUnoptimized(order.listingSnapshot.image)} sizes="144px" className="object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-ink/25"><Package className="h-10 w-10" aria-hidden /></span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-heading text-xl font-semibold break-words">
                  <Link href={`/listings/${order.listingSnapshot.listingId}`} className="hover:text-pine">{order.listingSnapshot.title}</Link>
                </h2>
                <p className="mt-1 text-sm break-words text-ink-soft">
                  {conditionLabel(order.listingSnapshot.condition)} · {order.listingSnapshot.location}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Seller: <span className="font-medium text-ink">{order.sellerId.slice(-8)}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <PriceTag>{formatBDT(order.amount)}</PriceTag>
                  <StatusBadge value={order.paymentStatus} label={`Payment: ${order.paymentStatus}`} />
                  <StatusBadge value={order.status} />
                </div>
              </div>
            </div>
            <p className="mt-5 text-sm break-words text-ink-soft">
              <span className="font-semibold text-ink">Shipping:</span> {shippingText(order)}
            </p>
            {order.refundRequested ? <p className="mt-2 text-sm font-medium text-rosewood">Refund requested — an admin is reviewing it.</p> : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <OrderActions order={order} viewer="buyer" hideReviewButton />
              <AppButton variant="secondary" size="sm" onPress={() => void onDownloadReceipt()} isPending={receiptBusy}>
                <Download className="mr-1.5 h-4 w-4" aria-hidden /> Download receipt
              </AppButton>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 ring-1 ring-line" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="mb-5 font-heading text-lg font-semibold">Order timeline</h2>
            <ol className="space-y-4">
              {steps.map((s, i) => (
                <li key={s.label} className="flex gap-3">
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-2", s.done ? "bg-pine text-white ring-pine" : "bg-white text-ink/30 ring-line")}>
                    {s.done ? <Check className="h-4 w-4" aria-hidden /> : <span className="text-xs font-bold">{i + 1}</span>}
                  </span>
                  <span>
                    <span className={cn("block font-medium", !s.done && "text-ink-soft")}>{s.label}</span>
                    {s.at ? <span className="block text-sm text-ink-soft">{formatDate(s.at)}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            {order.status === "cancelled" ? <p className="mt-4 text-sm font-medium text-rosewood">This order was cancelled.</p> : null}
            {order.status === "refunded" ? <p className="mt-4 text-sm font-medium text-rosewood">This order was refunded.</p> : null}
          </section>

          {order.status === "delivered" && !myReview ? (
            <div id="review">
              <ReviewForm orderId={order._id} />
            </div>
          ) : order.status === "delivered" && myReview ? (
            <section id="review" className="rounded-2xl bg-white p-6 ring-1 ring-line" aria-labelledby="my-review-heading">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="my-review-heading" className="font-heading text-lg font-semibold">Your review</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="flex gap-0.5 text-marigold-dark" aria-label={`${myReview.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={cn("h-5 w-5", i < myReview.rating && "fill-current")} aria-hidden />
                      ))}
                    </span>
                    <span className="text-sm text-ink-soft">
                      {myReview.rating}/5 · {formatDate(reviewEdited ? myReview.updatedAt : myReview.createdAt)}{reviewEdited ? " (edited)" : ""}
                    </span>
                  </div>
                </div>
                <button type="button" onClick={() => setEditingReview(true)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-pine ring-1 ring-line hover:bg-paper">
                  <Pencil className="h-4 w-4" aria-hidden /> Edit review
                </button>
              </div>
              <p className="mt-3 text-[15px] break-words whitespace-pre-line">{myReview.comment ?? "No comment."}</p>
              {editingReview ? <EditReviewModal key={myReview._id} review={myReview} onClose={() => setEditingReview(false)} /> : null}
            </section>
          ) : null}
        </div>

        <aside className="h-fit rounded-2xl bg-white p-6 ring-1 ring-line" aria-label="Order summary">
          <h2 className="font-heading text-lg font-semibold">Summary</h2>
          <dl className="mt-4 space-y-2.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-ink-soft">Order</dt><dd>{shortOrderId(order._id)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Placed</dt><dd>{formatDate(order.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Amount</dt><dd>{formatBDT(order.amount)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Payment</dt><dd className="capitalize">{order.paymentStatus}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Status</dt><dd className="capitalize">{order.status}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
