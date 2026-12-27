"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import type { Order } from "@/features/shared/types";
import { cancelOrder, deliverOrder, requestRefund, shipOrder } from "@/features/orders/api";
import { AppButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiErrorMessage } from "@/lib/errors";

type ConfirmKind = "cancel" | "refund" | null;

export function OrderActions({ order, viewer, detailBase = "/dashboard/user/orders", hideReviewButton = false }: { order: Order; viewer: "buyer" | "seller"; detailBase?: string; hideReviewButton?: boolean }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<ConfirmKind>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
  };

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(order._id),
    onSuccess: () => { toast.success("Order cancelled"); invalidate(); },
    onError: (e) => toast.danger("Could not cancel order", { description: apiErrorMessage(e) }),
  });
  const deliverMutation = useMutation({
    mutationFn: () => deliverOrder(order._id),
    onSuccess: () => { toast.success("Delivery confirmed — thanks!"); invalidate(); },
    onError: (e) => toast.danger("Could not confirm delivery", { description: apiErrorMessage(e) }),
  });
  const shipMutation = useMutation({
    mutationFn: () => shipOrder(order._id),
    onSuccess: () => { toast.success("Order marked as shipped"); invalidate(); },
    onError: (e) => toast.danger("Could not mark shipped", { description: apiErrorMessage(e) }),
  });
  const refundMutation = useMutation({
    mutationFn: () => requestRefund(order._id),
    onSuccess: () => { toast.success("Refund requested", { description: "An admin will process it via Stripe." }); invalidate(); },
    onError: (e) => toast.danger("Could not request refund", { description: apiErrorMessage(e) }),
  });

  const busy = cancelMutation.isPending || refundMutation.isPending;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {viewer === "buyer" ? (
        <>
          {order.status === "shipped" ? (
            <AppButton size="sm" onPress={() => deliverMutation.mutate()} isPending={deliverMutation.isPending} className="whitespace-nowrap">
              Mark delivered
            </AppButton>
          ) : null}
          {order.status === "delivered" && !hideReviewButton ? (
            <Link href={`${detailBase}/${order._id}#review`} className="inline-flex h-8 items-center rounded-lg bg-marigold px-3 text-sm font-semibold whitespace-nowrap text-ink hover:bg-marigold-dark">
              Leave review
            </Link>
          ) : null}
          {order.paymentStatus === "unpaid" && (order.status === "pending" || order.status === "confirmed") ? (
            <AppButton size="sm" variant="danger" onPress={() => setConfirm("cancel")} className="whitespace-nowrap">
              Cancel
            </AppButton>
          ) : null}
          {order.paymentStatus === "paid" && order.status !== "delivered" && order.status !== "refunded" && order.status !== "cancelled" && !order.refundRequested ? (
            <AppButton size="sm" variant="secondary" onPress={() => setConfirm("refund")} className="whitespace-nowrap">
              Request refund
            </AppButton>
          ) : null}
        </>
      ) : (
        <>
          {order.status === "confirmed" ? (
            <AppButton size="sm" onPress={() => shipMutation.mutate()} isPending={shipMutation.isPending} className="whitespace-nowrap">
              Mark shipped
            </AppButton>
          ) : null}
          {pathname !== `${detailBase}/${order._id}` ? (
            <Link href={`${detailBase}/${order._id}`} className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold whitespace-nowrap ring-1 ring-line hover:bg-paper">
              View
            </Link>
          ) : null}
        </>
      )}

      <ConfirmDialog
        isOpen={confirm === "cancel"}
        title="Cancel this order?"
        description="This unpaid order will be cancelled and the listing reservation released."
        confirmLabel="Yes, cancel order"
        danger
        isPending={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => { cancelMutation.mutate(); setConfirm(null); }}
      />
      <ConfirmDialog
        isOpen={confirm === "refund"}
        title="Request a refund?"
        description="An admin will review your request and process the refund through Stripe."
        confirmLabel="Request refund"
        isPending={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => { refundMutation.mutate(); setConfirm(null); }}
      />
    </div>
  );
}
