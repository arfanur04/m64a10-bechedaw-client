"use client";

import { useState } from "react";
import Image from "next/image";
import { Download, Package, Star } from "lucide-react";
import { Modal, toast } from "@heroui/react";
import { useAdminOrderDetail } from "@/features/admin/hooks";
import { useSellerReviews } from "@/features/reviews/hooks";
import { fetchReceipt } from "@/features/orders/api";
import { reviewReviewer, type AdminOrderDetail, type SellerSummary } from "@/features/shared/types";
import { ErrorState } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";
import { StatusBadge } from "@/components/ui/status-badge";
import { downloadReceiptPdf } from "@/lib/receipt";
import { conditionLabel, formatBDT, formatDate, shortOrderId } from "@/lib/format";
import { needsUnoptimized } from "@/lib/image-utils";

function partyLabel(party: SellerSummary | string): string {
  return typeof party === "string" ? `#${party.slice(-8)}` : `${party.name}${party.email ? ` (${party.email})` : ""}`;
}

function shippingText(order: AdminOrderDetail): string {
  const a = order.shippingAddress;
  if (typeof a === "string") return a;
  if (a && typeof a === "object") {
    const rec = a as Record<string, unknown>;
    return [rec.name, rec.phone, rec.address, rec.city, rec.notes].filter(Boolean).join(", ");
  }
  return "-";
}

/** Full order info (item, parties, payment, shipping, timeline, buyer review) in a modal. */
export function OrderDetailModal({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { data: order, isLoading, isError, refetch } = useAdminOrderDetail(orderId);
  const sellerId = order ? (typeof order.sellerId === "string" ? order.sellerId : order.sellerId._id) : "";
  const sellerReviews = useSellerReviews(sellerId);
  const [receiptBusy, setReceiptBusy] = useState(false);

  const orderReview = (sellerReviews.data?.data ?? []).find((r) => r.orderId === orderId);
  const reviewEdited = Boolean(orderReview && orderReview.updatedAt && orderReview.updatedAt !== orderReview.createdAt);

  const onReceipt = async () => {
    if (!order) return;
    setReceiptBusy(true);
    try {
      await downloadReceiptPdf(await fetchReceipt(order._id));
      toast.success("Receipt downloaded");
    } catch (e) {
      toast.danger("Could not download receipt", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setReceiptBusy(false);
    }
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Trigger className="hidden" aria-hidden tabIndex={-1} />
      <Modal.Backdrop>
        <Modal.Container size="lg">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>Order {shortOrderId(orderId)}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
                {isLoading ? (
                  <p className="text-sm text-ink-soft">Loading order details…</p>
                ) : isError || !order ? (
                  <ErrorState title="Order not found" message="This order could not be loaded." onRetry={() => void refetch()} />
                ) : (
                  <>
                    <div className="flex flex-wrap gap-5">
                      <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded-xl bg-paper">
                        {order.listingSnapshot.image ? (
                          <Image src={order.listingSnapshot.image} alt={order.listingSnapshot.title} fill unoptimized={needsUnoptimized(order.listingSnapshot.image)} sizes="144px" className="object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-ink/25"><Package className="h-10 w-10" aria-hidden /></span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-heading text-xl font-semibold break-words">{order.listingSnapshot.title}</h3>
                        <p className="mt-1 text-sm break-words text-ink-soft">{conditionLabel(order.listingSnapshot.condition)} · {order.listingSnapshot.location}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <PriceTag>{formatBDT(order.amount)}</PriceTag>
                          <StatusBadge value={order.paymentStatus} label={`Payment: ${order.paymentStatus}`} />
                          <StatusBadge value={order.status} />
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <p className="min-w-0 break-words"><span className="font-semibold">Buyer:</span> {partyLabel(order.buyerId)}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Seller:</span> {partyLabel(order.sellerId)}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Placed:</span> {formatDate(order.createdAt)}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Amount:</span> {formatBDT(order.amount)}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Payment:</span> {order.paymentStatus}{order.payment ? ` · ${order.payment.method} · ${order.payment.transactionId}` : ""}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Shipping:</span> {shippingText(order)}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Refund:</span> {order.refundRequested ? (order.refundReason ?? "Requested") : "—"}</p>
                      <p className="min-w-0 break-words"><span className="font-semibold">Timeline:</span> {order.statusHistory.map((h) => `${h.status} (${formatDate(h.changedAt)})`).join(" → ") || order.status}</p>
                    </div>

                    {orderReview ? (
                      <section aria-labelledby="order-modal-review-heading">
                        <h3 id="order-modal-review-heading" className="font-heading font-semibold">Buyer review</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="flex gap-0.5 text-marigold-dark" aria-label={`${orderReview.rating} out of 5 stars`}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={i < orderReview.rating ? "h-4 w-4 fill-current" : "h-4 w-4 opacity-30"} aria-hidden />
                            ))}
                          </span>
                          <span className="text-sm text-ink-soft">
                            {orderReview.rating}/5 · {formatDate(reviewEdited ? orderReview.updatedAt : orderReview.createdAt)}{reviewEdited ? " (edited)" : ""}
                          </span>
                        </div>
                        {reviewReviewer(orderReview)?.name ? (
                          <p className="mt-1 text-sm text-ink-soft">by {reviewReviewer(orderReview)?.name}</p>
                        ) : null}
                        <p className="mt-2 text-[15px] break-words whitespace-pre-line">{orderReview.comment ?? "No comment."}</p>
                      </section>
                    ) : null}
                  </>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer>
              {order ? (
                <AppButton variant="secondary" onPress={() => void onReceipt()} isPending={receiptBusy}>
                  <Download className="mr-1.5 h-4 w-4" aria-hidden /> Download receipt
                </AppButton>
              ) : null}
              <AppButton variant="secondary" onPress={onClose}>Close</AppButton>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
