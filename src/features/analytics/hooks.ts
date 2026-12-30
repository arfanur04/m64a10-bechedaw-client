"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminAnalytics, fetchBuyerAnalytics, fetchSellerAnalytics } from "@/features/analytics/api";
import { useSession } from "@/lib/auth-client";

// Buyer/seller analytics are per-user: key by session user (like useMe) so
// switching accounts in the same tab can't serve the previous account's
// stats from cache. Admin analytics is platform-wide data, unscoped.
export function useBuyerAnalytics() {
  const { data: session } = useSession();
  return useQuery({ queryKey: ["analytics", "buyer", session?.user?.id ?? "guest"], queryFn: fetchBuyerAnalytics });
}

export function useSellerAnalytics(topStatus?: string) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ["analytics", "seller", session?.user?.id ?? "guest", topStatus ?? "all"],
    queryFn: () => fetchSellerAnalytics(topStatus),
  });
}

export function useAdminAnalytics() {
  return useQuery({ queryKey: ["analytics", "admin"], queryFn: fetchAdminAnalytics });
}
