"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { fetchSellerReviews, fetchTestimonials } from "@/features/reviews/api";
import { fetchOrders } from "@/features/orders/api";
import type { Review } from "@/features/shared/types";

export function useSellerReviews(sellerId: string) {
  return useQuery({
    queryKey: ["reviews", "seller", sellerId],
    queryFn: () => fetchSellerReviews(sellerId, { limit: 100 }),
    enabled: Boolean(sellerId),
  });
}

export function useTestimonials() {
  return useQuery({ queryKey: ["reviews", "testimonials"], queryFn: fetchTestimonials });
}

/**
 * The API has no "my reviews" list endpoint, so reconstruct the buyer's own
 * reviews from their delivered orders' sellers (GET /reviews/seller/:id,
 * filtering reviewerId === me).
 */
export function useMyReviews(userId: string | undefined) {
  const ordersQuery = useQuery({
    queryKey: ["orders", userId ?? "guest", "buyer", "for-reviews"],
    queryFn: () => fetchOrders("buyer", { limit: 100 }),
    enabled: Boolean(userId),
  });
  const sellerIds = Array.from(
    new Set((ordersQuery.data?.data ?? []).map((o) => o.sellerId)),
  );
  const reviewQueries = useQueries({
    queries: sellerIds.map((sellerId) => ({
      queryKey: ["reviews", "seller", sellerId],
      queryFn: () => fetchSellerReviews(sellerId, { limit: 100 }),
      enabled: Boolean(userId),
    })),
  });
  const mine: Review[] = [];
  if (userId) {
    for (const q of reviewQueries) {
      for (const r of q.data?.data ?? []) {
        const reviewerId = typeof r.reviewerId === "string" ? r.reviewerId : r.reviewerId._id;
        if (reviewerId === userId) mine.push(r);
      }
    }
  }
  mine.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const isLoading = ordersQuery.isLoading || reviewQueries.some((q) => q.isLoading);
  const isError = ordersQuery.isError || reviewQueries.some((q) => q.isError);
  return { data: mine, isLoading, isError, refetch: ordersQuery.refetch };
}
