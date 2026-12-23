import { api } from "@/lib/api-client";
import type { AdminAnalytics, BuyerAnalytics, SellerAnalytics } from "@/features/shared/types";

export function fetchBuyerAnalytics() {
  return api.get<BuyerAnalytics>("/analytics/buyer");
}
export function fetchSellerAnalytics() {
  return api.get<SellerAnalytics>("/analytics/seller");
}
export function fetchAdminAnalytics() {
  return api.get<AdminAnalytics>("/analytics/admin");
}
