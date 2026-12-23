"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleX } from "lucide-react";
import { fetchOrder } from "@/features/orders/api";
import { PriceTag } from "@/components/ui/price-tag";

function CancelledContent({ orderId }: { orderId: string }) {
  const orderQuery = useQuery({
    queryKey: ["orders", orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: Boolean(orderId),
  });
  const listingId = orderQuery.data?.listingId;
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <PriceTag>Cancelled</PriceTag>
      <CircleX className="mt-6 h-14 w-14 text-rosewood" aria-hidden />
      <h1 className="mt-4 text-3xl font-bold">Payment cancelled.</h1>
      <p className="mt-2 text-ink-soft">
        No charge was made. {orderQuery.data && orderQuery.data.status === "cancelled" ? "The reservation was released, so the item is available again." : "You can try again whenever you are ready."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {listingId ? (
          <Link href={`/checkout?listingId=${listingId}`} className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-dark">
            Try checkout again
          </Link>
        ) : (
          <Link href="/listings" className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-dark">
            Browse listings
          </Link>
        )}
        <Link href="/" className="inline-flex h-11 items-center rounded-xl px-5 font-semibold ring-1 ring-line hover:bg-white">
          Go to homepage
        </Link>
      </div>
    </main>
  );
}

export default function PaymentCancelledPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  const params = use(searchParams);
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-24 text-center text-ink-soft">Loading…</main>}>
      <CancelledContent orderId={params.orderId ?? ""} />
    </Suspense>
  );
}
