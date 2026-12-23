"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminAnalytics, fetchBuyerAnalytics, fetchSellerAnalytics } from "@/features/analytics/api";

export function useBuyerAnalytics() {
  return useQuery({ queryKey: ["analytics", "buyer"], queryFn: fetchBuyerAnalytics });
}
export function useSellerAnalytics() {
  return useQuery({ queryKey: ["analytics", "seller"], queryFn: fetchSellerAnalytics });
}
export function useAdminAnalytics() {
  return useQuery({ queryKey: ["analytics", "admin"], queryFn: fetchAdminAnalytics });
}
