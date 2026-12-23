"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, LoaderCircle } from "lucide-react";
import { fetchOrder, fetchPaymentForOrder } from "@/features/orders/api";
import { PriceTag } from "@/components/ui/price-tag";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatBDT } from "@/lib/format";

function SuccessContent({ orderId }: { orderId: string }) {
  const orderQuery = useQuery({
    queryKey: ["orders", orderId, "payment-status"],
    queryFn: () => fetchOrder(orderId),
    enabled: Boolean(orderId),
    refetchInterval: (query) => (query.state.data?.paymentStatus === "paid" ? false : 3000),
  });
  const paymentQuery = useQuery({
    queryKey: ["payments", orderId],
    queryFn: () => fetchPaymentForOrder(orderId),
    enabled: Boolean(orderId),
  });

  const order = orderQuery.data;
  const paid = order?.paymentStatus === "paid" || paymentQuery.data?.status === "paid";

  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <PriceTag>{paid ? "Paid" : "Verifying"}</PriceTag>
      {paid ? (
        <BadgeCheck className="mt-6 h-14 w-14 text-pine" aria-hidden />
      ) : (
        <LoaderCircle className="mt-6 h-12 w-12 animate-spin text-marigold-dark" aria-hidden />
      )}
      <h1 className="mt-4 text-3xl font-bold">{paid ? "Payment verified." : "Verifying your payment…"}</h1>
      <p className="mt-2 text-ink-soft">
        {paid
          ? "Your seller has been notified of the order."
          : "Stripe has confirmed your checkout — we are confirming the order status from the API."}
      </p>
      {order ? (
        <div className="mt-8 w-full rounded-2xl bg-white p-6 text-left ring-1 ring-line">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-heading text-lg font-semibold">{order.listingSnapshot.title}</p>
              <p className="text-sm text-ink-soft">{formatBDT(order.amount)}</p>
            </div>
            <StatusBadge value={order.paymentStatus} />
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Order status: <span className="font-medium text-ink capitalize">{order.status}</span>
            {paymentQuery.data?.transactionId ? <> · Transaction {paymentQuery.data.transactionId.slice(0, 18)}…</> : null}
          </p>
        </div>
      ) : orderQuery.isError ? (
        <p className="mt-6 text-sm text-ink-soft">We could not load the live order status yet — check “My orders” in your dashboard.</p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {orderId ? (
          <Link href={`/dashboard/user/orders/${orderId}`} className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-dark">
            View my order
          </Link>
        ) : null}
        <Link href="/" className="inline-flex h-11 items-center rounded-xl px-5 font-semibold ring-1 ring-line hover:bg-white">
          Go to homepage
        </Link>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage({ searchParams }: { searchParams: Promise<{ orderId?: string; session_id?: string }> }) {
  const params = use(searchParams);
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-24 text-center text-ink-soft">Loading payment status…</main>}>
      <SuccessContent orderId={params.orderId ?? ""} />
    </Suspense>
  );
}
