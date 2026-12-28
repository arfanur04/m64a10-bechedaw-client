import { api } from "@/lib/api-client";
import type { Review } from "@/features/shared/types";

export function createReview(body: { orderId: string; rating: number; comment?: string }) {
  return api.post<Review>("/reviews", body);
}

export function fetchMyReviews() {
  return api.get<Review[]>("/reviews/mine");
}

export function fetchSellerReviews(sellerId: string, params: { page?: number; limit?: number } = {}) {
  return api.getPage<Review>(`/reviews/seller/${sellerId}`, params);
}

export function fetchTestimonials() {
  return api.get<Review[]>("/reviews/testimonials", undefined, false);
}

export function updateReview(id: string, body: { rating?: number; comment?: string }) {
  return api.patch<Review>(`/reviews/${id}`, body);
}

export function deleteReview(id: string) {
  return api.del(`/reviews/${id}`);
}
