"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMyReviews, fetchSellerReviews, fetchTestimonials } from "@/features/reviews/api";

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

/** The buyer's own reviews from GET /reviews/mine (exact, no reconstruction caps). */
export function useMyReviews(userId: string | undefined) {
  return useQuery({
    queryKey: ["reviews", "mine", userId ?? "guest"],
    queryFn: fetchMyReviews,
    enabled: Boolean(userId),
  });
}
